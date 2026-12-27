#!/usr/bin/env node
// hub-resource.mjs <hub-ip> read  <uri> [out.json]
// hub-resource.mjs <hub-ip> write <uri> <resource-file> <hetag> <etag>
//
// Read or write a single configuration resource over your own network. This tool only talks to
// the hub, but the hub sends changes on to your Logitech account when it can.
//
// It uses the hub's proxy.resource?put command: a hub that belongs to an account (mode 3) stores the resource itself and raises its config version; the
// remote then pulls the change over RF. See docs/local-config.md.
//
// "read" uses the 412 conflict trick: sending a wrong hetag makes the hub reply 412 WITH the
// current hetag, etag and resource. So you always read first, edit the saved file, then write
// back with the hetag it reported.
//
// Typical workflow (rename an activity):
//   hub-resource.mjs 192.168.1.50 read  "harmony://Account/<ACCOUNT_ID>/ActivityList" act.json
//       -> prints: code 412 | hetag: <HETAG> | etag: <ETAG> ; writes act.json
//   (edit act.json: change a Name inside "Activities")
//   hub-resource.mjs 192.168.1.50 write "harmony://Account/<ACCOUNT_ID>/ActivityList" act.json <HETAG> <ETAG>
//       -> prints: code 204  (success)
//
// Get your ACCOUNT_ID from:  hub-query.sh <hub-ip> 'setup.account?getProvisionInfo'  (field accountId)
// Common resource URIs: ActivityList, DeviceList, MapList, Settings (see hub-backup.mjs).
//
// Needs Node.js 22+. ALWAYS back up first (hub-backup.mjs). The hub sends a local
// change to your Logitech account within seconds if it has internet access.

import fs from 'node:fs';

const [ip, mode, uri, file, hetagArg, etagArg] = process.argv.slice(2);
if (!ip || !mode || !uri) {
  console.error('usage:\n  hub-resource.mjs <hub-ip> read  <uri> [out.json]\n  hub-resource.mjs <hub-ip> write <uri> <resource-file> <hetag> <etag>');
  process.exit(2);
}

const prov = await (await fetch(`http://${ip}:8088/`, {
  method: 'POST', headers: { 'Content-Type': 'application/json', Origin: 'http://sl.dhg.myharmony.com' },
  body: JSON.stringify({ id: 1, cmd: 'setup.account?getProvisionInfo', params: {} }),
})).json();
const hubId = prov.data.activeRemoteId;
if (!hubId) { console.error('No hub id (hub not provisioned to an account?)'); process.exit(1); }

const ws = new WebSocket(`ws://${ip}:8088/?domain=svcs.myharmony.com&hubId=${hubId}`);
await new Promise((ok, err) => { ws.onopen = ok; ws.onerror = () => err(new Error('WebSocket')); });
const ask = (id, cmd, params) => new Promise((ok) => {
  const t = setTimeout(() => ok({ code: 'timeout' }), 60000);
  ws.onmessage = (e) => { let m; try { m = JSON.parse(e.data); } catch { return; } if (m.id === id) { clearTimeout(t); ok(m); } };
  ws.send(JSON.stringify({ hubId, timeout: 60, hbus: { cmd, id, params } }));
});

if (mode === 'read') {
  const m = await ask('p1', 'proxy.resource?put', { uri, hetag: 'WRONG-ON-PURPOSE', etag: 'WRONG', resource: '{}' });
  const b = m.data || {};
  console.log(`code: ${b.code} | hetag: ${b.hetag} | etag: ${b.etag} | resource: ${(b.resource || '').length} bytes`);
  if (b.resource) { fs.writeFileSync(file || 'resource.json', b.resource); console.log('written to', file || 'resource.json'); }
} else if (mode === 'write') {
  if (!file || !hetagArg || !etagArg) { console.error('write needs <resource-file> <hetag> <etag>'); process.exit(2); }
  const resource = fs.readFileSync(file, 'utf8');
  const m = await ask('p2', 'proxy.resource?put', { uri, hetag: hetagArg, etag: etagArg, resource });
  console.log('write reply:', JSON.stringify(m.data));
} else {
  console.error('mode must be read or write');
  process.exit(2);
}
ws.close();
