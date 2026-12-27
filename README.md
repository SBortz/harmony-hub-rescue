# harmony-hub-rescue

Get a **Logitech Harmony Hub** working again, back it up, and change its configuration over your
own network. For hubs with the original firmware: no rooting, no flashing.

Logitech stopped making Harmony in 2021, and setup still depends on its servers. In December 2026
they were offline for more than two days. These are the steps and tools that brought a
real setup back (hub with firmware 4.15.600, a Harmony Ultimate and an Ultimate One), written down so
that others can do the same.

## What do you need?

| Problem | Go to | Needs Logitech's servers? |
|---|---|---|
| You do not know what is wrong | [docs/basics.md](docs/basics.md) and `hub-check.mjs` | no |
| You bought a used hub or remote | [docs/basics.md](docs/basics.md) | yes, once |
| The app cannot attach the hub to your account ("cannot connect to the network", E3600) | [docs/setup.md](docs/setup.md) | yes, once |
| The hub works and you want a backup, including the infrared codes | [docs/backup.md](docs/backup.md) | no |
| Rename, reorder or delete activities without the app | [docs/local-config.md](docs/local-config.md) | no |
| The remote shows old activities or does not sync | [docs/remotes.md](docs/remotes.md) | no |
| Buttons react late or not at all while Logitech's servers are down | [docs/offline.md](docs/offline.md) | no |

**Make a backup now, while everything works, and do not reset a working hub.** After a reset, the
original firmware needs Logitech's servers to get your setup back.

## What this cannot do

A hub that has been reset and has no account cannot be set up entirely offline with these tools.
Local editing works on a hub that already belongs to an account. If you want a hub that never needs
Logitech again, look at [Harmony-NG](https://github.com/Harmony-NG/harmony-ng) (replaces the
firmware) or [Melodious](https://github.com/schlambos/harmony-hub-control) (runs beside the original
firmware on a rooted hub). A backup is a good idea before you try either.

## Quick start

You need `bash`, `curl`, Python 3.8+ and **Node.js 22+**. Find the IP address of your hub in your router.

```bash
tools/hub-check.mjs 192.168.1.50                                   # is everything all right?
tools/hub-config-summary.mjs 192.168.1.50                          # your devices and activities
tools/hub-backup.mjs 192.168.1.50 ./backup                         # save everything
```

## Tools

| Tool | Purpose |
|---|---|
| `hub-check.mjs` | check the hub and say what to do next |
| `hub-query.sh` | send a read command to the hub |
| `hub-config-summary.mjs` | list devices and activities |
| `hub-backup.mjs` | save the whole configuration, including infrared codes |
| `hub-resource.mjs` | read or write one part of the configuration |
| `hub-ws.mjs` | send any command over the local WebSocket |
| `hub-log.sh` | show the radio link between hub and remote |
| `hub-bt.py` | talk to the hub over Bluetooth (first setup only, Linux) |
| `hub-crypt.mjs` | send an encrypted setup command |

The interface itself is described in [docs/protocol.md](docs/protocol.md).

## Related projects

- [Harmony-NG](https://github.com/Harmony-NG/harmony-ng): open firmware for the hub and the touchscreen remotes
- [Melodious](https://github.com/schlambos/harmony-hub-control): local control on a rooted hub, with apps
- [harmony-hub-setup](https://github.com/captivus/harmony-hub-setup): brings a reset hub onto your Wi-Fi over Bluetooth
- [Home Assistant](https://www.home-assistant.io/integrations/harmony/): controls the hub over the same local interface

## Legal

Independent project, not affiliated with or endorsed by Logitech. Contains no Logitech firmware,
code or keys. Use it only with hubs you own. See [NOTICE.md](NOTICE.md). MIT license.
