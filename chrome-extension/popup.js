// EN: Extension popup: the "me + all friends" queue (runner.js in its own tab), auto-click on profiles you open
//   (content.js) and the log. User commands go to the `ctl` key, which only the popup writes, so the queue tab
//   can never overwrite a Pause or Stop.
// RU: Окно расширения: очередь «я + все друзья» (runner.js в своей вкладке), автонажатие на открытых профилях
//   (content.js) и журнал. Команды пользователя идут в ключ `ctl`, который пишет только это окно, поэтому вкладка
//   очереди никогда не перезапишет Pause или Stop.
'use strict';

const DEFAULTS = { enabled: true, mode: 'all', onlySteamid: '', pauseSec: 60, skipFreshHours: 24, loop: true, loopGapMin: 60 };
const RUNNER_URL = 'https://steamhunters.com/#sh-autoupdate-runner';
// EN: no heartbeat from the queue tab for this long -> warning, "tab" reloads it
// RU: столько нет сигнала от вкладки очереди -> предупреждение, «tab» её перезагружает
const STALE_MS = 3 * 60e3;
const LOCALE = 'en-GB';      // 24-hour clock, day before month · 24-часовой формат, день перед месяцем
const ZERO = () => ({ ok: 0, private: 0, refused: 0, skipped: 0, error: 0 });
const RESULT = {
  'ok':        ['✓', 'updated'],
  'private':   ['🔒', 'checked, game details are private'],
  'refused':   ['✕', 'refused by the site'],
  'error':     ['✕', 'error'],
  'no-button': ['!', 'Update button not found or disabled'],
};
const $ = (id) => document.getElementById(id);
let settings = { ...DEFAULTS };

const hm = (ts) => new Date(ts).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
function fmtTime(ts) {
  const d = new Date(ts);
  return d.toDateString() === new Date().toDateString() ? hm(ts) : d.toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit' }) + ' ' + hm(ts);
}

// ---------- queue · очередь ----------
async function readQueue() {
  const { queue = {}, ctl = {}, runner = {} } = await chrome.storage.local.get(['queue', 'ctl', 'runner']);
  return { q: queue, mode: ctl.mode || 'run', beat: runner.at || 0 };
}

function renderQueue({ q, mode, beat }) {
  const st = q.status || 'idle';
  const total = (q.items || []).length, idx = Math.min(q.index || 0, total);
  const s = q.stats || {};
  const stopped = mode === 'stop' || st === 'idle';
  const active = !stopped && mode === 'run' && (st === 'running' || st === 'waiting');
  const canResume = !stopped && total > 0 && idx < total && (mode === 'pause' || st === 'paused');

  let text;
  if (stopped) text = 'Stopped';
  else if (mode === 'pause') text = 'Paused';
  else text = {
    running: q.message || 'running',
    waiting: (q.message || 'waiting') + (q.nextAt ? ` · until ${hm(q.nextAt)}` : ''),
    paused: 'Paused' + (q.message ? ': ' + q.message : ''),
    done: 'Done: ' + (q.message || 'round finished'),
  }[st] || st;

  $('qStatus').textContent = text;
  $('qStatus').title = text;
  $('qBar').style.width = total ? (100 * idx / total).toFixed(1) + '%' : '0';
  $('qOk').textContent = s.ok || 0;
  $('qPriv').textContent = s.private || 0;
  $('qRef').textContent = (s.refused || 0) + (s.error || 0);
  $('qSkip').textContent = s.skipped || 0;
  $('qPos').textContent = total ? `${idx} / ${total}` : '';
  $('qStart').textContent = canResume ? 'Resume' : 'Start';
  $('qStart').disabled = active;
  $('qPause').disabled = !active;
  $('qStop').disabled = stopped;
  const stale = active && Date.now() - beat > STALE_MS;
  $('qWarn').textContent = stale ? 'queue tab not responding, press "tab"' : '';
}
const refreshQueue = async () => renderQueue(await readQueue());

// EN: find the queue tab or open it pinned in the background; a tab without a recent heartbeat is reloaded
// RU: найти вкладку очереди или открыть её закреплённой в фоне; вкладка без недавнего сигнала перезагружается
async function ensureRunnerTab(focus) {
  const tabs = await chrome.tabs.query({ url: 'https://steamhunters.com/*' });
  const t = tabs.find((x) => (x.url || '').includes('#sh-autoupdate-runner'));
  if (t) {
    const { beat } = await readQueue();
    if (Date.now() - beat > STALE_MS) await chrome.tabs.reload(t.id);
    if (focus) { await chrome.tabs.update(t.id, { active: true }); await chrome.windows.update(t.windowId, { focused: true }); }
    return;
  }
  await chrome.tabs.create({ url: RUNNER_URL, pinned: true, active: !!focus });
}

$('qStart').addEventListener('click', async () => {
  const { q, mode } = await readQueue();
  const total = (q.items || []).length;
  const stopped = mode === 'stop' || !q.status || q.status === 'idle';
  const resume = !stopped && total > 0 && (q.index || 0) < total && (mode === 'pause' || q.status === 'paused');
  if (resume) {
    const set = { ctl: { mode: 'run', at: Date.now() } };
    if (q.status === 'paused') set.queue = { ...q, status: 'running', message: 'resuming' };
    await chrome.storage.local.set(set);
  } else {
    await chrome.storage.local.set({
      ctl: { mode: 'run', at: Date.now() },
      queue: { status: 'waiting', nextAt: 0, items: [], index: 0, stats: ZERO(), message: 'starting' },
    });
  }
  await ensureRunnerTab(false);
});
$('qPause').addEventListener('click', () => chrome.storage.local.set({ ctl: { mode: 'pause', at: Date.now() } }));
$('qStop').addEventListener('click', () => chrome.storage.local.set({
  ctl: { mode: 'stop', at: Date.now() },
  queue: { status: 'idle', items: [], index: 0, stats: ZERO(), message: '' },
}));
$('qTab').addEventListener('click', () => ensureRunnerTab(true));

// ---------- settings · настройки ----------
function fillSettings() {
  if (!['all', 'only'].includes(settings.mode)) settings.mode = DEFAULTS.mode;
  // EN: values saved by older versions (up to 168 h) are shown with the same limit the queue uses
  // RU: значения из старых версий (до 168 ч) показываются с тем же пределом, что использует очередь
  settings.skipFreshHours = Math.min(24, Math.max(0, Number(settings.skipFreshHours) || 0));
  $('enabled').checked = settings.enabled;
  document.querySelector(`input[name=mode][value=${settings.mode}]`).checked = true;
  $('onlySteamid').value = settings.onlySteamid;
  $('onlySteamid').disabled = settings.mode !== 'only';
  for (const k of ['pauseSec', 'skipFreshHours', 'loopGapMin']) $(k).value = settings[k];
  $('loop').checked = settings.loop;
  $('loopGapMin').disabled = !settings.loop;
}
async function save() {
  const num = (id, min, max) => Math.min(max, Math.max(min, parseInt($(id).value, 10) || min));
  settings = {
    enabled: $('enabled').checked,
    mode: document.querySelector('input[name=mode]:checked').value,
    onlySteamid: $('onlySteamid').value.replace(/\D/g, '').slice(0, 17),
    pauseSec: num('pauseSec', 10, 3600),
    skipFreshHours: num('skipFreshHours', 0, 24),
    loop: $('loop').checked,
    loopGapMin: num('loopGapMin', 5, 1440),
  };
  $('onlySteamid').disabled = settings.mode !== 'only';
  $('loopGapMin').disabled = !settings.loop;
  await chrome.storage.local.set({ settings });
}
for (const id of ['enabled', 'loop']) $(id).addEventListener('change', save);
document.querySelectorAll('input[name=mode]').forEach((r) => r.addEventListener('change', save));
$('onlySteamid').addEventListener('input', save);
for (const id of ['pauseSec', 'skipFreshHours', 'loopGapMin']) $(id).addEventListener('change', async () => { await save(); fillSettings(); });

// ---------- log · журнал ----------
function renderLog(log) {
  const ul = $('log');
  ul.replaceChildren();
  if (!log.length) {
    const li = document.createElement('li');
    li.style.display = 'block';
    li.innerHTML = '<span class="empty">No entries yet</span>';
    ul.append(li);
    return;
  }
  for (const e of log) {
    const [sign, title] = RESULT[e.result] || ['?', e.result];
    const li = document.createElement('li');
    li.title = `${title}${e.msg ? ': ' + e.msg : ''} · ${e.src === 'queue' ? 'queue' : 'opened profile'} · ${e.steamid}`;
    const mark = document.createElement('span');
    mark.className = RESULT[e.result] ? e.result : '';
    mark.textContent = sign;
    const a = document.createElement('a');
    a.href = 'https://steamhunters.com/profiles/' + (/^\d{17}$/.test(e.steamid) ? e.steamid : '');
    a.target = '_blank'; a.rel = 'noopener noreferrer'; a.textContent = e.name;
    const t = document.createElement('span');
    t.className = 'time'; t.textContent = fmtTime(e.ts);
    li.append(mark, a, t);
    ul.append(li);
  }
}
$('clear').addEventListener('click', async () => { await chrome.storage.local.set({ log: [] }); renderLog([]); });

chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== 'local') return;
  if (ch.log) renderLog(ch.log.newValue || []);
  if (ch.queue || ch.ctl || ch.runner) refreshQueue();
});

(async () => {
  $('ver').textContent = 'v' + chrome.runtime.getManifest().version;
  const { settings: st, log = [] } = await chrome.storage.local.get(['settings', 'log']);
  settings = { ...DEFAULTS, ...st };
  fillSettings();
  await refreshQueue();
  renderLog(log);
  setInterval(refreshQueue, 15000);
  // EN: enable transitions one frame later so the first frame is drawn in the final state
  // RU: плавные переходы включаются на кадр позже, чтобы первый кадр сразу был в конечном виде
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('ready')));
})();
