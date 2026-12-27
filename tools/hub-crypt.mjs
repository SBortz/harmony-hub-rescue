#!/usr/bin/env node
// hub-crypt.mjs <hub-ip> <nonce-file> <command> [params-json | -]
//
// Send an ENCRYPTED command to a Harmony Hub (port 8088). Needed for setup commands
// (notably setup.account?provision) when the hub has no account yet.
//
// Message format:
//   key = MD5(btNonce)            (16 bytes)
//   iv  = 16 zero bytes
//   cipher = AES-128-CBC, no auto padding, payload padded to 16 bytes with spaces
//   request  Content-Type: application/octet-stream, body = hex(ciphertext)
//   response = hex(ciphertext), decrypt the same way
//
// The btNonce is a one-time value the hub only hands out over Bluetooth (command "bt.nonce").
// Get it with hub-bt.py and pass the file it wrote here. See docs/setup.md. Needs Node.js 18+.
//
// '-' as the params argument reads the params JSON from stdin (so secrets never hit argv).
//
// Example (harmless check that the key works):
//   hub-crypt.mjs 192.168.1.50 nonce.json 'connect.ping'

import crypto from 'node:crypto';
import fs from 'node:fs';

const [ip, nonceFile, cmd, pArg] = process.argv.slice(2);
if (!ip || !nonceFile || !cmd) {
  console.error('usage: hub-crypt.mjs <hub-ip> <nonce-file> <command> [params-json | -]');
  process.exit(2);
}

// The nonce file is whatever hub-bt.py wrote: a JSON object with data.nonce somewhere in it.
const raw = fs.readFileSync(nonceFile, 'utf8');
const nonce = JSON.parse(raw.slice(raw.indexOf('{'))).data.nonce;
const key = crypto.createHash('md5').update(nonce, 'utf8').digest();
const iv = Buffer.alloc(16, 0);

let params;
if (pArg === '-') params = JSON.parse(fs.readFileSync(0, 'utf8'));
else if (pArg) params = JSON.parse(pArg);

const msg = { id: Math.floor(Math.random() * 99999999), cmd };
if (params) msg.params = params;
let plain = JSON.stringify(msg);
while (Buffer.byteLength(plain) % 16) plain += ' ';
const c = crypto.createCipheriv('aes-128-cbc', key, iv); c.setAutoPadding(false);
const body = Buffer.concat([c.update(plain, 'utf8'), c.final()]).toString('hex');

const timeout = Number(process.env.HUB_TIMEOUT || 200) * 1000;
const res = await fetch(`http://${ip}:8088/`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/octet-stream', Origin: 'http://sl.dhg.myharmony.com' },
  body, signal: AbortSignal.timeout(timeout),
});
const text = (await res.text()).trim();
console.error('HTTP', res.status, 'response length', text.length);
if (/^[0-9a-fA-F]+$/.test(text) && text.length % 32 === 0) {
  const d = crypto.createDecipheriv('aes-128-cbc', key, iv); d.setAutoPadding(false);
  console.log(Buffer.concat([d.update(Buffer.from(text, 'hex')), d.final()]).toString('utf8').trim());
} else {
  console.log(text); // plaintext error like {"code":"417"}
}
