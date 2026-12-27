# Backup

```bash
tools/hub-backup.mjs HUB_IP ./backup
```

This only reads. It needs a hub that belongs to an account (`mode: 3`) and writes one JSON file per part
of the configuration:

| File | Contents |
|---|---|
| `DeviceList.json` | your devices and their commands, each with its infrared code |
| `ProtocolList.json` | the timings of the infrared protocols those codes use |
| `ActivityList.json` | activities, their order and the devices they use |
| `MapList.json`, `FunctionList.json` | button assignments and functions |
| `CapabilityList.json`, `Settings.json`, `Context.json`, `AutomationConfig.json` | settings |
| `engine-config.json` | the configuration the hub built from all of this |

The hub refuses `InstallerInfo` and `PowerOnCommandList`. That is normal.

With `DeviceList` and `ProtocolList` you have the signals for your own devices, should you ever move to
other hardware.

**Keep the backup private.** It contains data about your account.

## Restoring

- A single part, on a hub that still has its account: [local-config.md](local-config.md).
- A hub that lost its account: [setup.md](setup.md). The configuration then comes back from your account.
- There is no tested way to load a complete backup into an empty hub with the original firmware.
