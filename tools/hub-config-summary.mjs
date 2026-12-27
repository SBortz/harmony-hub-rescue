#!/usr/bin/env node
// hub-config-summary.mjs <hub-ip> [out.json]
//
// Print a readable summary of the hub's devices and activities (and optionally save the full
// engine configuration to a file). Read-only, no cloud. Needs Node.js 22+.

const [ip, out] = process.argv.slice(2);
if (!ip) { console.error('usage: hub-config-summary.mjs <hub-ip> [out.json]'); process.exit(2); }

const prov = await (await fetch(`http://${ip}:8088/`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://sl.dhg.myharmony.com' },
  body: JSON.stringify({ id: 1, cmd: 'setup.account?getProvisionInfo', params: {} }),
})).json();
const hubId = prov.data.activeRemoteId;
if (!hubId) { console.error('No hub id (hub not provisioned to an account?)'); process.exit(1); }

const ws = new WebSocket(`ws://${ip}:8088/?domain=svcs.myharmony.com&hubId=${hubId}`);
const timer = setTimeout(() => { console.error('Timeout'); process.exit(1); }, 30000);
ws.onopen = () => ws.send(JSON.stringify({ hubId, timeout: 30,
  hbus: { cmd: 'vnd.logitech.harmony/vnd.logitech.harmony.engine?config', id: 'cfg', params: { verb: 'get' } } }));
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (m.id !== 'cfg') return;
  clearTimeout(timer);
  const d = m.data || {};
  if (out) { import('node:fs').then((fs) => fs.writeFileSync(out, JSON.stringify(m, null, 1))); }
  const devices = d.device || [];
  const activities = d.activity || [];
  console.log(`Devices (${devices.length}):`);
  for (const dev of devices) {
    const cmds = (dev.controlGroup || []).reduce((n, g) => n + (g.function || []).length, 0);
    console.log(`  ${dev.label ?? dev.id}  [${dev.manufacturer ?? ''} ${dev.model ?? ''}]  type ${dev.type ?? '?'}  ${cmds} commands`);
  }
  console.log(`Activities (${activities.length}):`);
  const ord = (a) => (a.activityOrder == null ? 999 : a.activityOrder);
  for (const a of [...activities].sort((x, y) => ord(x) - ord(y))) {
    console.log(`  [${a.activityOrder ?? '-'}] ${a.label ?? a.id}  (id ${a.id}, type ${a.type ?? '?'})`);
  }
  ws.close();
};
ws.onerror = (e) => { console.error('WebSocket error:', e.message); process.exit(1); };
