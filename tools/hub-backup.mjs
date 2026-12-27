#!/usr/bin/env node
// hub-backup.mjs <hub-ip> <output-dir>
//
// Download every configuration resource the hub has cached from the cloud, over the local
// WebSocket (proxy.resource?get) -- the same way the remote fetches them over RF. Read-only.
// This is the backup to make WHILE the cloud still works: it includes the IR codes
// (resource DeviceList) of your own devices. Keep it for yourself, do not publish it.
//
// Needs Node.js 22+. Output is one JSON file per resource in <output-dir>.

import fs from 'node:fs';

const [ip, out] = process.argv.slice(2);
if (!ip || !out) { console.error('usage: hub-backup.mjs <hub-ip> <output-dir>'); process.exit(2); }
fs.mkdirSync(out, { recursive: true, mode: 0o700 });

const prov = await (await fetch(`http://${ip}:8088/`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://sl.dhg.myharmony.com' },
  body: JSON.stringify({ id: 1, cmd: 'setup.account?getProvisionInfo', params: {} }),
})).json();
const acc = prov.data.accountId, rem = prov.data.activeRemoteId;
if (!acc || !rem) { console.error('Hub has no account -> nothing to back up.'); process.exit(1); }

const uris = {
  ActivityList: `harmony://Account/${acc}/ActivityList`,
  DeviceList: `harmony://Account/${acc}/DeviceList`,              // includes IR codes
  MapList: `harmony://Account/${acc}/MapList`,
  FunctionList: `harmony://Account/${acc}/FunctionList`,
  ProtocolList: `harmony://Account/${acc}/ProtocolList`,          // IR protocol timings
  CapabilityList: `harmony://Account/${acc}/CapabilityList`,
  InstallerInfo: `harmony://Account/${acc}/InstallerInfo`,
  PowerOnCommandList: `harmony://Account/${acc}/PowerOnCommandList`,
  Context: `harmony://Remote/${rem}/Context`,
  Settings: `harmony://Account/${acc}/Remote/${rem}/Settings`,
  AutomationConfig: 'dynamite://HomeAutomationService/Config/',
};

const ws = new WebSocket(`ws://${ip}:8088/?domain=svcs.myharmony.com&hubId=${rem}`);
await new Promise((ok, err) => { ws.onopen = ok; ws.onerror = () => err(new Error('WebSocket')); });
const wait = new Map();
ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } const f = wait.get(m.id); if (f) { wait.delete(m.id); f(m); } };
const ask = (id, cmd, params) => new Promise((ok) => {
  const t = setTimeout(() => { wait.delete(id); ok({ code: 'timeout' }); }, 60000);
  wait.set(id, (m) => { clearTimeout(t); ok(m); });
  ws.send(JSON.stringify({ hubId: rem, timeout: 60, hbus: { cmd, id, params } }));
});

for (const [name, uri] of Object.entries(uris)) {
  const m = await ask('r-' + name, 'proxy.resource?get', { uri });
  const txt = JSON.stringify(m, null, 1);
  fs.writeFileSync(`${out}/${name}.json`, txt);
  const d = m.data || {};
  console.log(`${name.padEnd(20)} code=${m.code} inner=${d.code ?? '-'} ${txt.length} bytes`);
}
const cfg = await ask('cfg', 'vnd.logitech.harmony/vnd.logitech.harmony.engine?config', { verb: 'get' });
fs.writeFileSync(`${out}/engine-config.json`, JSON.stringify(cfg, null, 1));
console.log('engine-config'.padEnd(20), 'code=' + cfg.code);
console.log('\nBackup written to', out);
console.log('NOTE: Context/AutomationConfig contain account URIs. Keep this backup private.');
ws.close();
