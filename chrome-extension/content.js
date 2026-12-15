// SteamHunters Friends Auto Updater: content script for profile pages.
// When a profile is opened, wait until the site enables the Update button, then press it.
// There is no interval. The only page load that is skipped is the reload the site performs after a
// successful update; without that check the result would be an endless "click -> reload -> click" loop.
//
// Site markup (captured 2026-12-15):
//   <html data-steamid="7656...">
//   <form id="updateForm" data-api-url="steam-users/<steamid>/update" data-api-method="post" data-reload>
//     <button type="submit" ... disabled data-enable-on-load><i class="fa fa-refresh"></i> Update</button>
// Site logic (bundles/scripts/shared, initApiForm): the button arrives disabled and is enabled after load;
// success -> location.reload(); failure -> "Please try again later", label back to "Update", button disabled.
(() => {
  'use strict';

  const TAG = '[sh-autoupdate]';
  const WAIT_MS = 15000;          // how long to wait for the button to become enabled
  const LOG_MAX = 50;             // log entries kept in storage
  const DEFAULTS = { enabled: true, mode: 'all', onlySteamid: '' };   // other settings keys belong to the queue
  const FLAG_TTL_MS = 10 * 60e3;   // a click marker older than this is ignored (the page was left mid-update)

  // the queue tab (runner.js) does its own requests; no auto-click there
  if (location.hash === '#sh-autoupdate-runner') return;

  // no data-steamid means this is not a profile page
  const steamid = document.documentElement.dataset.steamid;
  if (!/^\d{17}$/.test(steamid || '')) return;
  const FLAG = 'sh-autoupdate:clicked:' + steamid;   // per-tab marker: "we just clicked", value = time of the click
  const name = (document.querySelector('h1.media-heading')?.textContent || '').trim() || steamid;

  // --- log (shown in the extension popup) ---
  async function addLog(result) {
    const { log = [] } = await chrome.storage.local.get('log');
    log.unshift({ ts: Date.now(), steamid, name, result, src: 'page' });
    await chrome.storage.local.set({ log: log.slice(0, LOG_MAX) });
  }

  // --- on-page notice, rendered in a closed shadow DOM so site styles and ours do not interact ---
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

  // --- button lookup: only the profile update form; if the site changes it, nothing is clicked ---
  function findButton() {
    const el = document.querySelector('#updateForm button[type="submit"]');
    return el && !el.disabled ? el : null;
  }

  // wait for both rendering and removal of `disabled` (an attribute change, hence `attributes`)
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
    if (s.mode === 'only' && steamid !== s.onlySteamid) return;   // an empty or partial ID matches nothing

    // reload triggered by the site after a successful update: do not click, record success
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

    // a large profile can stay in "Updating" for minutes, so there is no timeout here:
    // on failure the site restores the "Update" label and does not reload -> clear the marker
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
