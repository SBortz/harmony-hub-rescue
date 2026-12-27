# Changing the configuration locally

A hub that belongs to an account (`mode: 3`) accepts configuration changes over your own network. You do not need
the app. We have tested this by renaming an activity, with Logitech's servers online. The hub saves the change before
it contacts them, so it should also work when they are down. Reordering and deleting use the same list, but we have not tested them.

> **The hub passes your change on to Logitech.** If it has internet access, it sends the change to your account by
> itself, within seconds. In our test the account was modified ten seconds after the local write. An earlier version
> of this page said that a change stays in the hub, and that was wrong. So do not experiment on a hub whose account
> matters to you, unless you have cut off its internet access first.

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

## What happens afterwards

The hub uses the change at once, and the remote fetches it. The hub also puts the change in a queue for your account
and sends it as soon as it can reach Logitech. From the way the queue works, a hub without internet access should send
it later, in the state the configuration has by then. We have not tested that part.

## Other parts

`DeviceList` and `MapList` have addresses of the same form, see [protocol.md](protocol.md). We have
not tested writing them.

The [Logitech Harmony IR archive](https://github.com/pickysysadmin/logitech-harmony-ir-archive) has codes for about
278,000 devices, in the same format as the `KeyCode` fields in `DeviceList`. In principle that is what you need to add
a device without Logitech. If you try it, please tell us how it went.
