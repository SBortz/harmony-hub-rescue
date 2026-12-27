# The local interface

What the tools in this repository use, for hubs with firmware 4.15.600.

## HTTP, port 8088

`POST /` with the header `Origin: http://sl.dhg.myharmony.com` and a JSON body:

```json
{"id": 1, "cmd": "connect.sysinfo?get", "params": {}}
```

| `mode` | Meaning | Plain JSON accepted for |
|---|---|---|
| 2 | no account | read commands |
| 3 | belongs to an account | `setup.account?getProvisionInfo` only, use the WebSocket for the rest |

Read commands: `setup.account?getProvisionInfo`, `connect.sysinfo?get`, `connect.ping`, `connect.rf?info`,
`connect.statedigest?get`, `connect.discoveryinfo?get`, `setup.firmware?status`, `wifi.status`.

### Setup commands

`setup.account?provision` has to be encrypted, with `Content-Type: application/octet-stream`:

```
key   = MD5(nonce)      16 bytes
iv    = 16 zero bytes
AES-128-CBC, message padded with spaces to a multiple of 16 bytes
body  = ciphertext as hex, the answer has the same format
```

Errors: `417` not allowed, `417.1` empty, `417.2` cannot be decrypted, `417.3` no nonce yet.

## WebSocket, port 8088

`ws://HUB_IP:8088/?domain=svcs.myharmony.com&hubId=<activeRemoteId>`, for hubs with an account:

```json
{"hubId": "<activeRemoteId>", "timeout": 30, "hbus": {"cmd": "<command>", "id": "1", "params": {}}}
```

Useful commands: `vnd.logitech.harmony/vnd.logitech.harmony.engine?config`,
`vnd.logitech.harmony/vnd.logitech.harmony.engine?getCurrentActivity`, `connect.rf?info`, `connect.unpair`,
`sys.logread`, `proxy.resource?get`, `proxy.resource?put`, `setup.sync` (contacts Logitech).

## Configuration

`proxy.resource?get` with `{"uri": "..."}`:

```
harmony://Account/<accountId>/ActivityList       also DeviceList, MapList, FunctionList,
                                                 ProtocolList, CapabilityList
harmony://Account/<accountId>/Remote/<activeRemoteId>/Settings
harmony://Remote/<activeRemoteId>/Context
```

`proxy.resource?put` takes `uri`, `hetag`, `etag` and `resource`. If the tags are out of date, the hub changes
nothing and answers `412` with the current tags and content. After a successful write, the hub sends the change to
Logitech if it can. `hub-resource.mjs read` uses this to get the tags.

## Bluetooth

Classic Bluetooth (RFCOMM), device name `HarmonyHub`, service `7e220001-04c0-4909-bd23-665c48550a83`, only
after pressing the Pair/Reset button. Each message is `FF 08 00 01 01 02 01`, the length, then the JSON:

- up to 62 bytes: one byte, `0x80 | length`
- longer: two bytes, `0xC0 | (length >> 8)` and `length & 0xFF`

Commands: `bt.nonce`, `wifi.networks`, `wifi.connect`, `connect.ping`, `setup.account?getProvisionInfo`,
`setup.account?provision`.
