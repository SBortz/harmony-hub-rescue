#!/bin/bash
# hub-query.sh <hub-ip> <command> [params-json]
#
# Send a plaintext read command to a Harmony Hub on its local port 8088.
# Works without an account and without encryption for read-only commands.
#
# Examples:
#   hub-query.sh 192.168.1.50 'setup.account?getProvisionInfo'
#   hub-query.sh 192.168.1.50 'connect.sysinfo?get'
#   hub-query.sh 192.168.1.50 'connect.statedigest?get'
#   hub-query.sh 192.168.1.50 'wifi.status' '{"donotresolve":1}'
#
# Useful read commands that work without an account:
#   connect.sysinfo?get, connect.ping, connect.rf?info, connect.statedigest?get,
#   connect.discoveryinfo?get, setup.firmware?status, wifi.status, rf.info
set -euo pipefail
ip=${1:?usage: hub-query.sh <hub-ip> <command> [params-json]}
cmd=${2:?usage: hub-query.sh <hub-ip> <command> [params-json]}
params=${3:-}
id=$RANDOM
if [ -n "$params" ]; then
  body="{\"id\":$id,\"cmd\":\"$cmd\",\"params\":$params}"
else
  body="{\"id\":$id,\"cmd\":\"$cmd\"}"
fi
curl -sS --max-time 15 -X POST "http://$ip:8088/" \
  -H 'Content-Type: application/json' \
  -H 'Origin: http://sl.dhg.myharmony.com' \
  -d "$body"
echo
