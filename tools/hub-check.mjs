#!/usr/bin/env node
// hub-check.mjs <hub-ip>
//
// Ask a Harmony Hub how it is doing and say what to do next: does it answer, does it belong to an
// account, is the wrong discovery address stored (the setup bug), which remotes are paired?
//
// Read-only. The output contains no account, network or serial data, so you can post it when you
// ask for help. Exit code: 0 = nothing found, 1 = something to fix, 2 = wrong usage.
//
// Needs Node.js 22+.

const ip = process.argv[2];
if (!ip) { console.error('usage: hub-check.mjs <hub-ip>'); process.exit(2); }

const RIGHT = 'https://svcs.myharmony.com/Discovery/Discovery.svc';
const MODELS = { 97: 'Harmony Ultimate Hub', 106: 'Harmony Home Hub' };
let problems = 0;
const line = (mark, text, hint) => {
  if (mark === '!!') problems++;
  console.log(`${mark}  ${text}`);
  if (hint) console.log(`    -> ${hint}`);
};

async function http(cmd) {
  const r = await fetch(`http://${ip}:8088/`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://sl.dhg.myharmony.com' },
    body: JSON.stringify({ id: 1, cmd, params: {} }), signal: AbortSignal.timeout(10000),
  });
  return r.json();
}

let info;
try { info = (await http('setup.account?getProvisionInfo')).data; } catch { /* handled below */ }
if (!info) {
  line('!!', 'No answer from a hub at this address.', 'Is the address right and the hub on your Wi-Fi? See docs/basics.md');
  process.exit(1);
}
line('ok', 'The hub answers.');

const mode = Number(info.mode);
if (mode === 3) line('ok', 'The hub belongs to an account.');
else if (mode === 2) line('!!', 'The hub has no account.', 'See docs/setup.md');
else line('--', `Unknown mode ${info.mode}.`);

const address = info.discoveryServer || '';
if (address === RIGHT) line('ok', 'The discovery address is right.');
else if (!address) line('--', 'No discovery address stored.');
else line('!!', `The discovery address is wrong: ${address}`, 'This is the setup bug, see docs/setup.md');

// A hub with an account answers everything else only over the WebSocket, one without only over HTTP.
let ask = http;
let ws;
if (mode === 3) {
  const hubId = info.activeRemoteId;
  ws = new WebSocket(`ws://${ip}:8088/?domain=svcs.myharmony.com&hubId=${hubId}`);
  const open = await new Promise((done) => {
    const t = setTimeout(() => done(false), 10000);
    ws.onopen = () => { clearTimeout(t); done(true); };
    ws.onerror = () => { clearTimeout(t); done(false); };
  });
  if (!open) {
    line('!!', 'The hub refuses the WebSocket connection.', 'Unplug the hub, plug it in again and repeat this check.');
    process.exit(1);
  }
  let n = 0;
  ask = (cmd) => new Promise((done, fail) => {
    const id = `c${++n}`;
    const t = setTimeout(() => fail(new Error('timeout')), 10000);
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.id === id) { clearTimeout(t); done(m); }
    };
    ws.send(JSON.stringify({ hubId, timeout: 10, hbus: { cmd, id, params: {} } }));
  });
}
const get = async (cmd) => { try { return (await ask(cmd)).data ?? null; } catch { return null; } };

const sys = await get('connect.sysinfo?get');
if (sys) {
  const skin = Number(sys.skin);
  line('--', `Model: ${MODELS[skin] ?? 'unknown'} (skin ${skin}), firmware ${sys.fw_ver}`);
}

const wlan = (await get('wifi.status'))?.wlan;
if (wlan) line('--', `Wi-Fi: ${wlan.status}, signal ${wlan.signal_strength} dBm`);

const rf = await get('connect.rf?info');
if (rf) {
  const count = Number(rf.DeviceCount ?? 0);
  if (count > 1) line('--', `${count} remotes paired.`, 'If one of them does not sync, see docs/remotes.md');
  else line('--', count === 1 ? '1 remote paired.' : 'No remote paired.');
}

if (mode === 3) {
  const state = await get('connect.statedigest?get');
  if (state) {
    if (state.isSetupComplete) line('ok', 'Setup is complete.');
    else line('!!', 'Setup is not complete.', 'See docs/setup.md');
  }
}
ws?.close();

console.log(problems ? `\n${problems} thing(s) to fix.` : '\nNothing to fix. Make a backup: tools/hub-backup.mjs');
process.exitCode = problems ? 1 : 0;
