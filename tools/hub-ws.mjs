#!/usr/bin/env node
// hub-ws.mjs <hub-ip> [hub-id] [command] [params-json]
//
// Send one command to a Harmony Hub over its local WebSocket interface (port 8088) and print
// the reply. This is the same interface Home Assistant uses. Needs Node.js 22+ (global WebSocket).
//
// The hub id is the "activeRemoteId" from setup.account?getProvisionInfo. If you omit it, this
// script fetches it for you.
//
// Examples:
//   hub-ws.mjs 192.168.1.50
//       -> dumps the full engine configuration
//   hub-ws.mjs 192.168.1.50 - 'vnd.logitech.harmony/vnd.logitech.harmony.engine?getCurrentActivity' '{}'
//   hub-ws.mjs 192.168.1.50 - 'vnd.logitech.connect/vnd.logitech.statedigest?get' '{}'

const [ip, hubIdArg, cmd = 'vnd.logitech.harmony/vnd.logitech.harmony.engine?config',
       params = '{"verb":"get"}'] = process.argv.slice(2);
if (!ip) {
  console.error('usage: hub-ws.mjs <hub-ip> [hub-id] [command] [params-json]');
  process.exit(2);
}

async function getHubId() {
  const r = await fetch(`http://${ip}:8088/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: 'http://sl.dhg.myharmony.com' },
    body: JSON.stringify({ id: 1, cmd: 'setup.account?getProvisionInfo', params: {} }),
  });
  const j = await r.json();
  return j.data.activeRemoteId;
}

const hubId = hubIdArg && hubIdArg !== '-' ? hubIdArg : await getHubId();
if (!hubId) { console.error('No hub id (is the hub provisioned to an account?)'); process.exit(1); }

const ws = new WebSocket(`ws://${ip}:8088/?domain=svcs.myharmony.com&hubId=${hubId}`);
const timer = setTimeout(() => { console.error('Timeout'); process.exit(1); }, 30000);
ws.onopen = () => ws.send(JSON.stringify({ hubId, timeout: 30, hbus: { cmd, id: 'q1', params: JSON.parse(params) } }));
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id !== 'q1') return;
  clearTimeout(timer);
  console.log(JSON.stringify(m, null, 1));
  ws.close();
};
ws.onerror = (e) => { console.error('WebSocket error:', e.message); process.exit(1); };
