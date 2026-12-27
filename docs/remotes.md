# Remotes that do not sync

The remote talks to the hub over its own 2.4 GHz radio link, not over Wi-Fi. If the connection is poor, move
it closer to the hub, not to the router.

## Two remotes paired: only the last one gets answers

The hub remembers several remotes, but ours answered only the one in the last slot. The other remote kept
showing old activities and lost the connection every few minutes, although nothing was broken.

```bash
# Which remotes are paired?
tools/hub-ws.mjs HUB_IP - 'connect.rf?info' '{}'

# Which model is it? Take EquadID and RFID from the answer above.
tools/hub-ws.mjs HUB_IP - 'connect.sysinfo?get' '{"EquadID":"<equad>","RFID":"<rfid>"}'

# Remove the one you no longer use (slot 1 to 6)
tools/hub-ws.mjs HUB_IP - 'connect.unpair' '{"deviceIdx":2}'
```

`skin` tells you the model: 0x64 is the Harmony Ultimate, 0x66 the Ultimate One.

## The Ultimate One does work with a hub

It is often said that the Ultimate One is infrared only. Ours paired with the hub over radio and runs all
activities through it. If the touchscreen of your Ultimate is broken, an Ultimate One can take its place.

## Adding a remote

1. Pair it with the hub from the menu of the remote. `connect.rf?info` then lists it.
2. Put it in its charging cradle or on a USB wall charger. It then takes over the account and the activities
   from the hub. Connected to a computer it does not do this.

## Looking closer

```bash
tools/hub-query.sh HUB_IP 'setup.account?getProvisionInfo'   # note activeRemoteId
tools/hub-log.sh HUB_IP ACTIVE_REMOTE_ID 60
```

Good: requests from the remote, including `proxy.resource?get`. Bad: repeated `hot_send_timeout`, `TX error`
or `Link Loss`. Then check for a second paired remote, the battery and the distance.
