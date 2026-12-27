# When Logitech's servers are down

Activities, infrared and the radio link to the remote are handled by the hub itself. Even so, an outage can be
felt: from 9 to 12 December 2026 the servers were offline, and
[owners reported](https://www.wespeakiot.com/logitech-harmony-cloud-outage/) buttons that reacted minutes
late or not at all. The hub apparently kept waiting for servers that did not answer.

## What owners reported to help

1. Do **not** reset the hub or the remote. Setting them up again needs the servers.
2. Block internet access for the hub in your router, but leave it on your Wi-Fi.
3. Unplug the hub, plug it in again and test the remote.
4. Allow internet access again when the servers are back.

We have not tested this ourselves, and Logitech has not confirmed it.

## What works without the servers

| | |
|---|---|
| Activities, infrared, remote | yes, with the caveat above |
| [Home Assistant](https://www.home-assistant.io/integrations/harmony/) and the tools here | yes, they use the local interface |
| Backup and local changes | yes |
| Official app, Alexa, Google Assistant | no |
| Setting up a hub again, adding devices from Logitech's database | no |
