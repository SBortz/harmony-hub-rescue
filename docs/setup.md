# Attaching a hub to your account again

For a hub that has no account (`mode: 2`, for example after a reset) when the official app fails
with *"cannot connect to the network"* or E3600.

## Why it fails

During Bluetooth setup, the Android app (seen with 5.7.17) stores this discovery address in the hub:

```
https://svcs.myharmony.com/discovery
```

The hub appends `/Discovery/Discovery.svc` to it. The resulting address does not exist. The hub also
takes the part before `/Discovery` as a host name for its internet check, and
`svcs.myharmony.com/discovery` is not a valid host name. So the check always fails and the hub reports
code 507, *"Internet is not available"*, although hub and network are fine.

The fix is to store the correct address:

```
https://svcs.myharmony.com/Discovery/Discovery.svc
```

You can see what your hub has stored:

```bash
tools/hub-query.sh HUB_IP 'setup.account?getProvisionInfo'    # field discoveryServer
```

## What you need

- The hub on your Wi-Fi, answering the command above with `mode: 2`. The app's Wi-Fi step usually works.
  If it does not, [harmony-hub-setup](https://github.com/captivus/harmony-hub-setup) can do it.
- A Linux machine with a Bluetooth adapter near the hub, and root on it.
- Your own Harmony account. Logitech's servers must be up for step 4.

Setup commands have to be encrypted with a value (the *nonce*) that the hub gives out only over
Bluetooth, after you press its button.

## Steps

`HUB_IP` is the address of the hub, `HUB_BT` its Bluetooth address.

```bash
# 1. Note the Bluetooth address (field bt_addr)
tools/hub-query.sh HUB_IP 'connect.sysinfo?get'

# 2. Press the Pair/Reset button briefly (the light blinks), then read the nonce, as root
umask 077
tools/hub-bt.py HUB_BT cmd auto '{"cmd": "bt.nonce", "id":1}' 30 > nonce.json
tools/hub-crypt.mjs HUB_IP nonce.json 'connect.ping'          # harmless test of the key

# 3. Store the correct address. The hub still has no account.
tools/hub-crypt.mjs HUB_IP nonce.json 'setup.account?provision' \
  '{"provisionInfo":{"authToken":"","discoveryServer":"https://svcs.myharmony.com/Discovery/Discovery.svc","susChannel":"Production","email":"","name":"Harmony Hub","mode":2}}'

# getProvisionInfo now shows the new address and an additional field discoveryServerCF
tools/hub-query.sh HUB_IP 'setup.account?getProvisionInfo'
```

**4. Finish in the official app.** Open it on the same network, choose the hub that is already there and
sign in. If it asks for the Pair/Reset button, press it once. Leave the hub powered for a few minutes
afterwards.

**5. Check and back up.**

```bash
tools/hub-query.sh HUB_IP 'setup.account?getProvisionInfo'    # mode: 3
tools/hub-config-summary.mjs HUB_IP                           # your devices and activities
tools/hub-backup.mjs HUB_IP ./backup
rm nonce.json
```

## What has been tested

Steps 1 to 3 fixed the error on our hub, and all devices and activities came back from the account. We
did not use the app for step 4. That the app completes the restore from this state is reported by the
[harmony-hub-setup](https://github.com/captivus/harmony-hub-setup) project, which stores the same address.
If the app writes the wrong address again, step 3 can be repeated. Reports are welcome.

The hub closes the Bluetooth connection after giving out the nonce, so read it once and reuse the file.
Do not share it, and only attach hubs to an account that is yours.
