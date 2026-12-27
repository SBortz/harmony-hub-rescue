# Changing the configuration locally

A hub that belongs to an account (`mode: 3`) accepts configuration changes over your own network. We
renamed an activity this way: the hub's log showed no contact with Logitech while writing, and the hub
raised its configuration version, which is what makes the remote fetch the change. Reordering and deleting
use the same list, but we have only tested renaming.

**Back up first:** `tools/hub-backup.mjs HUB_IP ./backup`

## Example: rename an activity

```bash
tools/hub-query.sh HUB_IP 'setup.account?getProvisionInfo'      # note accountId
URI="harmony://Account/ACCOUNT_ID/ActivityList"

# 1. Read. Prints two version tags, hetag and etag, and writes act.json
tools/hub-resource.mjs HUB_IP read "$URI" act.json
cp act.json act-before.json

# 2. Change a "Name" under "Activities" in act.json

# 3. Write it back with the two tags from step 1 (etag including its quotation marks)
tools/hub-resource.mjs HUB_IP write "$URI" act.json HETAG '"ETAG"'
#    code 204 means success
```

To undo it, read again (the tags have changed) and write `act-before.json` with the new tags.

Change one thing at a time in the file the hub gave you. Do not build one from scratch.

## Will it stay?

The hub keeps the change and also puts it in a queue for Logitech. The queue is sent with the next sync,
for example one started from the app. Without a sync, the change stays only in your hub. If the hub is
set up again, it loads the version stored in your account.

## Other parts

`DeviceList` and `MapList` have addresses of the same form, see [protocol.md](protocol.md). We have
not tested writing them.

The [Logitech Harmony IR archive](https://github.com/pickysysadmin/logitech-harmony-ir-archive) has codes for about
278,000 devices, in the same format as the `KeyCode` fields in `DeviceList`. In principle that is what you need to add
a device without Logitech. If you try it, please tell us how it went.
