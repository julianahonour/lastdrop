#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
umask 077
mkdir -p keystores
if [[ -e keystores/lastdrop-mainnet ]]; then
  printf '%s\n' 'LastDrop signer already exists. Leaving the keystore unchanged.'
  exit 1
fi
cast_bin=./node_modules/.bin/cast
printf '%s\n' 'LastDrop mainnet signer. Enter a unique passphrase in this terminal and store it in your password manager.'
address=$(env -u CAST_PASSWORD "$cast_bin" wallet new keystores lastdrop-mainnet --json | python3 -c 'import json, sys; print(json.load(sys.stdin)[0]["address"])')
printf '%s\n' "$address" > keystores/lastdrop-mainnet.address
printf 'Public deployment address: %s\n' "$address"
