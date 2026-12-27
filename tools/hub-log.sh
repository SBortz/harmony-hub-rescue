#!/bin/bash
# hub-log.sh <hub-ip> <hub-id> [tail-lines]
#
# Pull the hub's syslog over the local WebSocket and show the RF link to the remote as a
# timeline: the remote's requests (transport "ltcp"), sync activity, and RF errors
# (link loss, timeouts). Handy for diagnosing a remote that will not sync.
#
# The hub id is the "activeRemoteId" from: hub-query.sh <hub-ip> 'setup.account?getProvisionInfo'
#
# Needs Node.js 22+ (uses hub-ws.mjs next to this script) and Python 3.
set -euo pipefail
here=$(dirname "$0")
ip=${1:?usage: hub-log.sh <hub-ip> <hub-id> [tail-lines]}
id=${2:?usage: hub-log.sh <hub-ip> <hub-id> [tail-lines]}
n=${3:-40}
tmp=$(mktemp)
node "$here/hub-ws.mjs" "$ip" "$id" 'sys.logread' '{}' > "$tmp.json" 2>/dev/null
python3 - "$tmp.json" "$n" <<'PY'
import json, sys
log = json.load(open(sys.argv[1]))['data']['log']
n = int(sys.argv[2])
print(f"{len(log)} log lines; {log[0][7:19]} .. {log[-1][7:19]}")
import collections
c = collections.Counter()
for l in log:
    if 'transport: ltcp' in l and 'processMessage(req)' in l:
        cmd = l.split('cmd:')[-1].split(']')[0].strip()
        c[cmd] += 1
print("Remote requests (ltcp) by command:")
for k, v in c.most_common():
    print(f"  {v:>3}  {k}")
print("Timeline (sync / remote requests / RF errors):")
keys = ('transport: ltcp', 'cmd: setup.sync', 'hot_send_timeout', 'TX error',
        'Link Loss', 'unexpected ack', 'proxy.resource', 'Syncing', 'No changes')
rows = [l for l in log if any(k in l for k in keys) and 'processMessage(res)' not in l]
for l in rows[-n:]:
    body = l.split(']: ', 1)[-1] if ']: ' in l else l
    print("  " + body.strip()[:150])
PY
rm -f "$tmp" "$tmp.json"
