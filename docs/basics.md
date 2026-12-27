# Good to know first

## The light on the hub

| Light | Meaning |
|---|---|
| red | not set up, or not on your Wi-Fi |
| blinking red after a short press of the button | ready for Bluetooth setup |
| green | on your Wi-Fi |

The hub only works with **2.4 GHz** Wi-Fi.

## Check your hub

```bash
tools/hub-check.mjs HUB_IP
```

It only reads, and says what to do next. The output contains no account data, so you can post it when you
ask for help.

## Your account

Your devices and activities are stored in your Harmony account. We found no way to change its email address.

- Try to sign in now, not when the hub has failed.
- Keep that email address. If you lose it, you cannot reset the password. If it is on a domain of your own
  and the domain expires, somebody else can register it.
- [Make a backup](backup.md).

## Buying or selling used

- **A used hub** can still belong to the previous owner's account. The app offers to discard the existing
  configuration. Do that and use your own account, never theirs. If the app then cannot attach the hub, see
  [setup.md](setup.md).
- **Before you sell a hub**, reset it, so that it no longer carries your account.
- **The Harmony Ultimate and the Ultimate One look alike** and are easy to mix up. Both work with a hub.
  Connected by USB, `concordance -i -v` ([concordance](https://github.com/jaymzh/concordance)) shows the
  model. Paired with a hub, [remotes.md](remotes.md) shows how to ask it.
- Setting up a used hub needs Logitech's servers.
