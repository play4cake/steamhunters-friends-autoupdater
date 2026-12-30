// EN: SteamHunters Friends Auto Updater: content script for profile pages.
//   When a profile is opened, wait until the site enables the Update button, then press it.
//   There is no interval. The only page load that is skipped is the reload the site performs after a
//   successful update; without that check the result would be an endless "click -> reload -> click" loop.
//
//   Site markup (captured 2026-12-15):
//     <html data-steamid="7656...">
//     <form id="updateForm" data-api-url="steam-users/<steamid>/update" data-api-method="post" data-reload>
//       <button type="submit" ... disabled data-enable-on-load><i class="fa fa-refresh"></i> Update</button>
//   Site logic (bundles/scripts/shared, initApiForm): the button arrives disabled and is enabled after load;
//   success -> location.reload(); failure -> "Please try again later", label back to "Update", button disabled.
// RU: SteamHunters Friends Auto Updater: скрипт для страниц профилей.
//   Когда профиль открыт, ждём, пока сайт включит кнопку Update, и нажимаем её.
//   Интервала нет. Пропускается только одна загрузка страницы: перезагрузка, которую сайт делает после
//   успешного обновления; без этой проверки получился бы бесконечный цикл «нажатие -> перезагрузка -> нажатие».
//
//   Разметка сайта (записана 2026-12-15):
//     <html data-steamid="7656...">
//     <form id="updateForm" data-api-url="steam-users/<steamid>/update" data-api-method="post" data-reload>
//       <button type="submit" ... disabled data-enable-on-load><i class="fa fa-refresh"></i> Update</button>
//   Логика сайта (bundles/scripts/shared, initApiForm): кнопка приходит выключенной и включается после загрузки;
//   успех -> location.reload(); неудача -> «Please try again later», на кнопке снова «Update», кнопка выключена.
(() => {
  'use strict';

  const TAG = '[sh-autoupdate]';
  const WAIT_MS = 15000;          // how long to wait for the button to become enabled · сколько ждать, пока кнопка включится
  const LOG_MAX = 50;             // log entries kept in storage · сколько записей журнала хранить
  // EN: other settings keys belong to the queue
  // RU: другие ключи настроек относятся к очереди
  const DEFAULTS = { enabled: true, mode: 'all', onlySteamid: '' };
  // EN: a click marker older than this is ignored (the page was left mid-update)
  // RU: более старая отметка о нажатии не учитывается (страницу покинули посреди обновления)
  const FLAG_TTL_MS = 10 * 60e3;

  // EN: the queue tab (runner.js) does its own requests; no auto-click there
  // RU: вкладка очереди (runner.js) сама отправляет запросы; здесь автонажатия нет
  if (location.hash === '#sh-autoupdate-runner') return;

  // EN: no data-steamid means this is not a profile page
  // RU: нет data-steamid - значит, это не страница профиля
  const steamid = document.documentElement.dataset.steamid;
  if (!/^\d{17}$/.test(steamid || '')) return;
  // EN: per-tab marker: "we just clicked", value = time of the click
  // RU: отметка вкладки: «мы только что нажали», значение = время нажатия
  const FLAG = 'sh-autoupdate:clicked:' + steamid;
  const name = (document.querySelector('h1.media-heading')?.textContent || '').trim() || steamid;

  // --- log (shown in the extension popup) · журнал (виден в окне расширения) ---
  async function addLog(result) {
    const { log = [] } = await chrome.storage.local.get('log');
    log.unshift({ ts: Date.now(), steamid, name, result, src: 'page' });
    await chrome.storage.local.set({ log: log.slice(0, LOG_MAX) });
  }

  // --- on-page notice · уведомление на странице ---
  // EN: rendered in a closed shadow DOM so site styles and ours do not interact
  // RU: рисуется в закрытом shadow DOM, чтобы стили сайта и наши не влияли друг на друга
  function toast(text, kind) {
    const host = document.createElement('div');
    const root = host.attachShadow({ mode: 'closed' });
    const color = { run: '#66c0f4', ok: '#5ba32b', err: '#d9534f' }[kind] || '#66c0f4';
    root.innerHTML = `
      <style>
        .t { position: fixed; right: 18px; bottom: 18px; z-index: 2147483647;
             display: flex; align-items: center; gap: 10px; max-width: 340px;
             padding: 10px 14px; border-radius: 6px; border-left: 4px solid ${color};
             background: #171a21f2; color: #c7d5e0; box-shadow: 0 6px 20px #0008;
             font: 13px/1.35 Roboto, Arial, sans-serif; opacity: 0; transform: translateY(8px);
             transition: opacity .25s, transform .25s; }
        .t.on { opacity: 1; transform: none; }
        b { color: #fff; font-weight: 700; }
      </style>
      <div class="t"><b>SH</b><span></span></div>`;
    root.querySelector('span').textContent = text;
    document.documentElement.appendChild(host);
    const el = root.querySelector('.t');
    requestAnimationFrame(() => el.classList.add('on'));
    setTimeout(() => { el.classList.remove('on'); setTimeout(() => host.remove(), 300); }, 4500);
  }

  // --- button lookup · поиск кнопки ---
  // EN: only the profile update form; if the site changes it, nothing is clicked
  // RU: только форма обновления профиля; если сайт её изменит, ничего не нажимается
  function findButton() {
    const el = document.querySelector('#updateForm button[type="submit"]');
    return el && !el.disabled ? el : null;
  }

  // EN: wait for both rendering and removal of `disabled` (an attribute change, hence `attributes`)
  // RU: ждём и появления кнопки, и снятия `disabled` (это изменение атрибута, поэтому `attributes`)
  function waitButton() {
    return new Promise((resolve) => {
      const found = findButton();
      if (found) return resolve(found);
      const obs = new MutationObserver(() => {
        const b = findButton();
        if (b) { obs.disconnect(); clearTimeout(timer); resolve(b); }
      });
      obs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
      const timer = setTimeout(() => { obs.disconnect(); resolve(null); }, WAIT_MS);
    });
  }

  async function main() {
    const { settings } = await chrome.storage.local.get('settings');
    const s = { ...DEFAULTS, ...settings };
    if (!s.enabled) return;
    // EN: an empty or partial ID matches nothing
    // RU: пустой или неполный ID ни с чем не совпадает
    if (s.mode === 'only' && steamid !== s.onlySteamid) return;

    // EN: reload triggered by the site after a successful update: do not click, record success
    // RU: перезагрузка, которую сайт сделал после успешного обновления: не нажимаем, записываем успех
    const clickedAt = Number(sessionStorage.getItem(FLAG)) || 0;
    sessionStorage.removeItem(FLAG);
    if (clickedAt && Date.now() - clickedAt < FLAG_TTL_MS) {
      console.info(TAG, 'profile updated (reloaded by the site), not clicking');
      toast('Profile updated', 'ok');
      await addLog('ok');
      return;
    }

    const btn = await waitButton();
    if (!btn) {
      console.warn(TAG, 'Update button not found or still disabled');
      await addLog('no-button');
      return;
    }
    sessionStorage.setItem(FLAG, String(Date.now()));
    console.info(TAG, 'clicking Update for ' + steamid);
    toast('Updating ' + name + '…', 'run');
    btn.click();

    // EN: a large profile can stay in "Updating" for minutes, so there is no timeout here:
    //   on failure the site restores the "Update" label and does not reload -> clear the marker
    // RU: большой профиль может оставаться в «Updating» минутами, поэтому таймаута здесь нет:
    //   при неудаче сайт возвращает надпись «Update» и не перезагружает страницу -> убираем отметку
    const poll = setInterval(async () => {
      if (!btn.isConnected) { clearInterval(poll); return; }
      if (btn.textContent.trim() === 'Update') {
        clearInterval(poll);
        sessionStorage.removeItem(FLAG);
        console.warn(TAG, 'update refused by the site; it will be retried on the next visit');
        toast('Refused by the site, try again later', 'err');
        await addLog('refused');
      }
    }, 2000);
  }

  main().catch((e) => console.error(TAG, e));
})();
