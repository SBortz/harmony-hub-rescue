# harmony-hub-rescue

Back up your **Logitech Harmony Hub**, find out what is wrong with it, and get it working again, over your
own network. For hubs with the original firmware: no rooting, no flashing.

Logitech stopped making Harmony in 2021, and setup still depends on its servers. In December 2026
they were offline for more than two days. **Make a backup now, while everything works, and do not reset a
working hub.** After a reset, the original firmware needs Logitech's servers to get your setup back.

## Start here

You need `bash`, `curl`, Python 3.8+ and **Node.js 22+**. Find the IP address of your hub in your router.

```bash
git clone https://github.com/SBortz/harmony-hub-rescue && cd harmony-hub-rescue
tools/hub-check.mjs 192.168.1.50              # is everything all right?
tools/hub-backup.mjs 192.168.1.50 ./backup    # save everything, including the infrared codes
```

Both only read. Nothing on the hub is changed.

## What do you need?

| Problem | Go to | Needs Logitech's servers? |
|---|---|---|
| You want a backup, including the infrared codes | [docs/backup.md](docs/backup.md) | no |
| You do not know what is wrong | [docs/basics.md](docs/basics.md) and `hub-check.mjs` | no |
| The remote shows old activities or does not sync | [docs/remotes.md](docs/remotes.md) | no |
| Buttons react late or not at all while Logitech's servers are down | [docs/offline.md](docs/offline.md) | no |
| Rename an activity without the app | [docs/local-config.md](docs/local-config.md) | no |
| The app cannot attach the hub to your account ("cannot connect to the network", E3600) | [docs/setup.md](docs/setup.md) | yes, once |
| You bought a used hub or remote | [docs/basics.md](docs/basics.md) | yes, once |

The steps come from one real setup: hub with firmware 4.15.600, a Harmony Ultimate and an Ultimate One.

## How far can you go without Logitech?

**Your hub still belongs to your account:** very far. Using it, backing it up and changing its configuration all
work over your own network. If the hub has internet access, it [passes changes on](docs/local-config.md) to your
Logitech account. For the infrared codes of other devices there is the
[Logitech Harmony IR archive](https://github.com/pickysysadmin/logitech-harmony-ir-archive), with about 278,000
devices from Logitech's database. Its codes have the same format the hub uses: for one device we compared, all 80
were identical to those in our backup. So adding a new device locally should be possible too, but we have
**not tested** that yet.

**Your hub was reset and has no account:** not with these tools. The original firmware needs Logitech's servers
once. [Melodious](https://github.com/schlambos/harmony-hub-control) can set up such a hub offline, on a rooted hub,
and [Harmony-NG](https://github.com/Harmony-NG/harmony-ng) replaces the firmware. Make a backup before you try either.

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

- [Logitech Harmony IR archive](https://github.com/pickysysadmin/logitech-harmony-ir-archive): infrared codes and protocols for about 278,000 devices
- [Harmony-NG](https://github.com/Harmony-NG/harmony-ng): open firmware for the hub and the touchscreen remotes
- [Melodious](https://github.com/schlambos/harmony-hub-control): local control on a rooted hub, with apps
- [harmony-hub-setup](https://github.com/captivus/harmony-hub-setup): brings a reset hub onto your Wi-Fi over Bluetooth
- [Home Assistant](https://www.home-assistant.io/integrations/harmony/): controls the hub over the same local interface

## Made with AI

This project was made with very heavy use of AI (Claude Code): the analysis, the scripts and the texts. The steps were
carried out on our own hub, and the pages say what has not been tested. Please check for yourself before you
change anything, and report mistakes.

## Legal

Independent project, not affiliated with or endorsed by Logitech. Contains no Logitech firmware,
code or keys. Use it only with hubs you own. See [NOTICE.md](NOTICE.md). MIT license.
