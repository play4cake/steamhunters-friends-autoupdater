// SteamHunters Friends Auto Updater: the "me + all friends" queue.
// Active ONLY in the tab https://steamhunters.com/#sh-autoupdate-runner, which the popup opens pinned and in
// the background. Requests are sent from the user's own browser session (signed in through Steam), like the
// Update button, just for a list of profiles. A server-side runner is not an option: the site answers
// datacenter IPs with a Cloudflare challenge.
//
// Site internals (captured 2026-12-15 from /id/<name>/friends):
//   - the friends page embeds `model: {"listData":{"pagedList":{"items":[...],"totalCount":N,"pageSize":100}}}`;
//     each item has steamId (string), name, profileUpdated (ms), hasPrivateGameDetails; dates are new Date(ms);
//   - Update = POST https://steamhunters.com/api/steam-users/<steamid>/update with __RequestVerificationToken
//     in a header and in the body (the token is on every page, #antiForgeryToken input). The site treats any
//     2xx response without an error as success: the body may be JSON {success, data, error:{message}}, plain
//     text or empty (HttpService in bundles/scripts/shared, checked 2026-12-16). On 524 (Cloudflare timeout)
//     the site retries by itself.
// Friends with private game details are NOT skipped: the request is how the site finds out that a profile has
// become public, and then all its stats are loaded. Until then an accepted request is counted as "private",
// not as "ok". Your own profile is skipped while it is private.
//
// Storage keys (chrome.storage.local):
//   ctl      {mode: run|pause|stop}  written only by the popup; the user's command always wins
//   queue    {status, items, index, stats, nextAt, message, ...}  written by the runner (and by the popup on Start/Stop)
//   runner   {owner, at}  heartbeat of the tab that owns the queue
//   settings, log
(() => {
  'use strict';
  if (location.hash !== '#sh-autoupdate-runner') return;

  const TAG = '[sh-runner]';
  const API = 'https://steamhunters.com/api';
  const DEF = { pauseSec: 60, skipFreshHours: 24, loop: true, loopGapMin: 60 };
  const LIMITS = { pauseSec: [10, 3600], skipFreshHours: [0, 24], loopGapMin: [5, 1440] };
  const LOG_MAX = 50;
  const BACKOFF_FAILS = 3;            // this many refusals or errors in a row -> wait BACKOFF_MIN
  const BACKOFF_MIN = 10;
  const MAX_PAGES = 100;              // friends pages per round (100 profiles each)
  const BEAT_MS = 30e3;               // heartbeat, also while a request is in progress
  const OWNER_STALE_MS = 3 * 60e3;    // a queue tab silent for this long can be replaced by another one
  const RELOAD_KEY = 'sh-runner-reloads';
  const RELOAD_MAX = 2;               // automatic reloads per RELOAD_WINDOW_MS, then pause
  const RELOAD_WINDOW_MS = 10 * 60e3;
  const ZERO = () => ({ ok: 0, private: 0, refused: 0, skipped: 0, error: 0 });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isSteamId = (v) => typeof v === 'string' && /^\d{17}$/.test(v);

  // One queue tab does the work. The id survives reloads of the same tab (sessionStorage),
  // so a token refresh does not hand the queue over; any other queue tab stays on standby.
  const ID_KEY = 'sh-runner-id';
  const ME = sessionStorage.getItem(ID_KEY) || crypto.randomUUID();
  sessionStorage.setItem(ID_KEY, ME);
  const TITLE = document.title;

  let busy = false;
  let standby = false;
  let owning = false;                 // this tab has confirmed ownership at least once
  let timer = null;

  // ---------- storage ----------
  const get = (keys) => chrome.storage.local.get(keys);

  async function load() {
    const { queue = {}, settings = {}, ctl = {} } = await get(['queue', 'settings', 'ctl']);
    const s = { ...DEF, ...settings };
    for (const [k, [lo, hi]] of Object.entries(LIMITS)) s[k] = Math.min(hi, Math.max(lo, Number(s[k]) || lo));
    return {
      q: { status: 'idle', items: [], index: 0, stats: ZERO(), ...queue },
      s,
      mode: ctl.mode || 'run',
    };
  }
  // merge into the stored queue; after Stop nothing is written, so a finished request cannot revive the queue
  async function patch(p) {
    const { queue = {}, ctl = {} } = await get(['queue', 'ctl']);
    if (ctl.mode === 'stop') return false;
    await chrome.storage.local.set({ queue: { ...queue, ...p } });
    return true;
  }
  const pause = (message) => patch({ status: 'paused', message });
  async function addLog(steamid, name, result, msg) {
    const { log = [] } = await get('log');
    log.unshift({ ts: Date.now(), steamid, name, result, msg, src: 'queue' });
    await chrome.storage.local.set({ log: log.slice(0, LOG_MAX) });
  }

  // ---------- ownership ----------
  // only the owner beats; a new tab takes over solely through ownsQueue() once the owner has gone silent
  async function beat() {
    const { runner = {} } = await get('runner');
    if (runner.owner === ME) await chrome.storage.local.set({ runner: { owner: ME, at: Date.now() } });
  }
  function setStandby(on) {
    standby = on;
    document.title = (on ? '⏸ SH queue (standby) · ' : '▶ SH queue · ') + TITLE;
  }
  async function ownsQueue() {
    const { runner = {} } = await get('runner');
    if (runner.owner && runner.owner !== ME && Date.now() - (runner.at || 0) < OWNER_STALE_MS) {
      if (!standby) setStandby(true);
      return false;
    }
    if (runner.owner !== ME) {
      // claim, then confirm after a random delay: if two tabs claim at once, the last writer wins
      await chrome.storage.local.set({ runner: { owner: ME, at: Date.now() } });
      await sleep(500 + Math.random() * 1000);
      const { runner: now = {} } = await get('runner');
      if (now.owner !== ME) { setStandby(true); return false; }
    }
    if (standby) setStandby(false);
    owning = true;
    return true;
  }

  // ---------- page parsing ----------
  // cut a JSON object starting at '{' (aware of strings and escapes)
  function sliceObject(text, start) {
    let depth = 0, inStr = false, esc = false;
    for (let i = start; i < text.length; i++) {
      const c = text[i];
      if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
      if (c === '"') inStr = true;
      else if (c === '{') depth++;
      else if (c === '}' && --depth === 0) return text.slice(start, i + 1);
    }
    throw new Error('unterminated JSON');
  }
  function parseAfter(text, marker) {
    const i = text.indexOf(marker);
    if (i < 0) return null;
    const raw = sliceObject(text, text.indexOf('{', i));
    return JSON.parse(raw.replace(/new Date\((-?\d+)\)/g, '$1'));
  }
  // signed-in user: sh.identity = {"steamId":...} in an inline script on every page
  function identity() {
    for (const s of document.scripts) {
      if (s.textContent.includes('sh.identity = {')) {
        const id = parseAfter(s.textContent, 'sh.identity = ');
        return id && isSteamId(id.steamId) ? id : null;
      }
    }
    return null;
  }
  function token() {
    return document.querySelector('#antiForgeryToken input')?.value
        || document.querySelector('input[name="__RequestVerificationToken"]')?.value || '';
  }
  const isChallenge = () => /just a moment/i.test(TITLE) || !!document.querySelector('#challenge-form, #challenge-running');

  // all friends pages; the list normally includes your own profile
  async function loadFriends(me) {
    const out = new Map();
    let page = 1, pages = 1;
    do {
      await patch({ message: `loading friends: page ${page}${pages > 1 ? ' of ' + pages : ''}` });
      const r = await fetch(`/profiles/${me}/friends?page=${page}&sort=updated`, { credentials: 'include' });
      const html = await r.text();
      if (r.status === 403 && /Just a moment|challenge/i.test(html)) throw new Error('cf');
      if (!r.ok) throw new Error('friends page: HTTP ' + r.status);
      const m = parseAfter(html, 'model: {"listData"');
      const pl = m?.listData?.pagedList;
      if (!pl || !Array.isArray(pl.items)) throw new Error('no friends list on the page (site layout changed?)');
      if (!pl.items.length) break;
      const size = pl.pageSize > 0 ? pl.pageSize : pl.items.length;
      pages = Math.min(MAX_PAGES, Math.max(1, Math.ceil((pl.totalCount || 0) / size)));
      for (const x of pl.items) {
        if (!isSteamId(x.steamId)) continue;      // only well-formed IDs go into request URLs
        out.set(x.steamId, { steamId: x.steamId, name: String(x.name || x.steamId), updated: Number(x.profileUpdated) || 0,
                             private: !!x.hasPrivateGameDetails });
      }
      page++;
      if (page <= pages) await sleep(1500);   // go easy on the site
    } while (page <= pages);
    if (!out.has(me)) out.set(me, { steamId: me, name: me, updated: 0, private: false });
    // own profile first, then the least recently updated (never updated = 0 comes first)
    return [...out.values()].sort((a, b) => (b.steamId === me) - (a.steamId === me) || a.updated - b.updated);
  }

  // ---------- one update (the same API request as the Update button) ----------
  // short description of an unexpected response for the log; long token-like strings are cut out
  function describe(r, type, text) {
    const start = text.replace(/[\w+/=-]{24,}/g, '[...]').replace(/\s+/g, ' ').slice(0, 150);
    return `unexpected response (HTTP ${r.status}, ${type || 'no content type'}): ${start || 'empty'}`;
  }
  async function updateProfile(steamid) {
    const t = token();
    if (!t) return { result: 'token' };
    for (let attempt = 1; attempt <= 3; attempt++) {
      let r;
      try {
        r = await fetch(`${API}/steam-users/${steamid}/update`, {
          method: 'POST', credentials: 'include',
          headers: { '__RequestVerificationToken': t, 'Accept': 'application/json; IEEE754Compatible=true',
                     'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
          body: new URLSearchParams({ __RequestVerificationToken: t }),
        });
      } catch (e) { return { result: 'error', msg: 'network: ' + e.message }; }
      if (r.status === 524) {                                         // the site does the same
        if (attempt < 3) { await sleep(5000); continue; }
        return { result: 'error', msg: 'Cloudflare timeout (524), 3 attempts' };
      }
      const text = (await r.text()).trim();                             // X-Heartbeat pads the body with spaces
      if (r.status === 403 && /Just a moment|challenge/i.test(text)) return { result: 'cf' };
      if (r.status === 429) return { result: 'ratelimit', wait: (+r.headers.get('Retry-After') || BACKOFF_MIN * 60) };
      if (r.status === 400 && /antiforgery|verification/i.test(text)) return { result: 'token' };
      const type = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
      let j = null, parsed = false;
      try { j = JSON.parse(text); parsed = true; } catch { /* not JSON */ }
      if (j && (j.success === false || j.error)) return { result: 'refused', msg: j.error?.message || '' };
      if (!r.ok) return { result: 'refused', msg: j?.message || 'HTTP ' + r.status };
      // a whole web page (sign-in, maintenance) or broken JSON is not an answer of the update API
      if (type === 'text/html' || /^<(!doctype|html)/i.test(text) || (type === 'application/json' && !parsed)) {
        return { result: 'error', msg: describe(r, type, text) };
      }
      return { result: 'ok' };                                          // the same rule as on the site
    }
    return { result: 'error', msg: 'no response' };
  }

  // ---------- reload with a limit ----------
  async function reloadOrPause(reason) {
    const now = Date.now();
    const recent = JSON.parse(sessionStorage.getItem(RELOAD_KEY) || '[]').filter((t) => now - t < RELOAD_WINDOW_MS);
    if (recent.length >= RELOAD_MAX) {
      await pause(`${reason}; reloading did not help. Check that you are signed in, then press Resume`);
      return;
    }
    recent.push(now);
    sessionStorage.setItem(RELOAD_KEY, JSON.stringify(recent));
    await patch({ message: `${reason}, reloading the tab` });
    location.reload();
  }

  // ---------- main loop ----------
  function schedule(ms) { clearTimeout(timer); timer = setTimeout(step, ms); }

  async function step() {
    if (busy) return;
    busy = true;
    try {
      const { q, s, mode } = await load();
      if (mode !== 'run') return;                                      // paused or stopped by the user
      if (q.status !== 'running' && q.status !== 'waiting') return;    // idle, paused by the queue, done
      if (!(await ownsQueue())) { schedule(60000); return; }
      const now = Date.now();

      // the page must be usable: no Cloudflare interstitial, signed in, token present
      if (isChallenge()) { await pause('Cloudflare check: open this tab, wait for the site to load, press Resume'); return; }
      const me = identity();
      if (!me) { await pause('not signed in: sign in through Steam in this tab, then press Resume'); return; }
      if (!token()) { await reloadOrPause('no site token on the page'); return; }

      // waiting (between rounds / after failures / when asked by the site); afterwards resume at the same index
      if (q.status === 'waiting') {
        if (now < (q.nextAt || 0)) { schedule(Math.min(q.nextAt - now, 60000)); return; }
        if (!(await patch({ status: 'running' }))) return;
      }

      // new round (list empty or finished): reload the friends list
      if (!q.items.length || q.index >= q.items.length) {
        const items = await loadFriends(me.steamId);
        await patch({ status: 'running', items, index: 0, cycleStartedAt: now, me: me.steamId,
                      stats: ZERO(), failRow: 0, message: `list: ${items.length} profiles` });
        schedule(500); return;
      }

      // skip recently updated profiles, and your own one while it is private, in one pass, without timers
      // (Chrome throttles timers in background tabs)
      const stats = { ...ZERO(), ...q.stats };
      let i = q.index;
      const freshMs = s.skipFreshHours * 3600e3;
      const isFresh = (x) => freshMs > 0 && x.updated && now - x.updated < freshMs;
      const isOwnPrivate = (x) => x.private && x.steamId === me.steamId;
      while (i < q.items.length && (isFresh(q.items[i]) || isOwnPrivate(q.items[i]))) { stats.skipped++; i++; }
      if (i >= q.items.length) { await finishCycle(s, stats); return; }

      const it = q.items[i];
      if (!isSteamId(it.steamId)) { await patch({ index: i + 1, stats }); schedule(500); return; }
      await patch({ index: i, stats, current: it.name, message: `updating ${it.name}` });

      // last check right before the request: the user may have paused, another tab may own the queue
      if ((await load()).mode !== 'run') return;
      if (!(await ownsQueue())) { schedule(60000); return; }
      const res = await updateProfile(it.steamId);

      if (res.result === 'cf') { await pause('Cloudflare check: open this tab, wait for the site to load, press Resume'); return; }
      if (res.result === 'token') { await reloadOrPause('site token rejected'); return; }
      if (res.result === 'ratelimit') {
        await patch({ status: 'waiting', nextAt: Date.now() + res.wait * 1000, index: i,
                      message: `rate limited by the site (${Math.ceil(res.wait / 60)} min)` });
        schedule(60000); return;
      }

      // accepted, but the friends list says the game details are private: no stats to load yet
      const result = res.result === 'ok' && it.private ? 'private' : res.result;
      stats[result]++;
      await addLog(it.steamId, it.name, result, res.msg);
      const failRow = res.result === 'ok' ? 0 : (q.failRow || 0) + 1;
      const next = i + 1;
      if (next >= q.items.length) { await patch({ index: next, stats }); await finishCycle(s, stats); return; }

      if (failRow >= BACKOFF_FAILS) {
        await patch({ status: 'waiting', nextAt: Date.now() + BACKOFF_MIN * 60e3, index: next, stats, failRow: 0,
                      message: `${failRow} failures in a row, waiting ${BACKOFF_MIN} min` });
        schedule(60000); return;
      }
      await patch({ index: next, stats, failRow,
                    message: result === 'private' ? `checked ${it.name} (private)`
                      : result === 'ok' ? `updated ${it.name}` : `${it.name}: ${res.msg || res.result}` });
      schedule(s.pauseSec * 1000);
    } catch (e) {
      console.error(TAG, e);
      await pause(e.message === 'cf' ? 'Cloudflare check: open this tab, wait for the site to load, press Resume'
                                     : 'error: ' + e.message);
    } finally {
      busy = false;
    }
  }

  async function finishCycle(s, stats) {
    if (s.loop) {
      await patch({ status: 'waiting', items: [], index: 0, stats, nextAt: Date.now() + s.loopGapMin * 60e3,
                    message: `round finished, next in ${s.loopGapMin} min` });
      schedule(60000);
    } else {
      await patch({ status: 'done', stats, message: 'round finished' });
    }
  }

  // commands from the popup arrive through storage
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== 'local') return;
    if (ch.ctl) {
      if (ch.ctl.newValue?.mode === 'run') schedule(300); else clearTimeout(timer);
    }
    if (ch.queue) {
      const o = ch.queue.oldValue?.status, n = ch.queue.newValue?.status;
      if (n !== o && (n === 'running' || n === 'waiting')) schedule(300);
    }
  });
  // heartbeat: lets the popup see that the queue tab is alive and keeps other queue tabs on standby
  setInterval(() => { beat().catch(() => {}); }, BEAT_MS);
  // closing or reloading the owner tab releases the queue at once, so a new tab need not wait for OWNER_STALE_MS
  window.addEventListener('pagehide', () => {
    if (owning && !standby) chrome.storage.local.set({ runner: { owner: null, at: 0 } });
  });

  document.title = '▶ SH queue · ' + TITLE;
  schedule(1000);
})();
