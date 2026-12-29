#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../dist"
host=journey.yunyoujun.cn
target=journey.yunyoujun.cn.pages.dnsoe4.com
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

# Route just these requests to Makers. Keep the real Host and TLS server name.
fetch() {
  curl --silent --show-error --fail --compressed --retry 2 \
    --connect-timeout 15 --max-time 90 \
    --connect-to "$host:443:$target:443" --connect-to "$host:80:$target:80" \
    --dump-header "$tmp/headers" --output "$tmp/body" "$@"
}

compare() {
  local path=$1 file=$2 status
  echo "Checking /${path}"
  status=$(fetch --write-out '%{http_code}' "https://$host/$path")
  if [[ $status != 200 ]]; then
    echo "Expected HTTP 200 for /$path, got $status" >&2
    exit 1
  fi
  cmp "$file" "$tmp/body"
}

compare '' index.html
if ! grep -Eiq '^(eo-log-uuid:|eo-cache-status:|server: *edgeone)' "$tmp/headers"; then
  echo 'Missing EdgeOne headers. Check the assigned CNAME and network routing.' >&2
  exit 1
fi

for query in autoplay=1 preview=year preview=turn preview=xiaoyun; do
  compare "?$query" index.html
done
while IFS= read -r -d '' file; do
  compare "${file#./}" "$file"
done < <(find . -type f ! -path './index.html' -print0)

echo 'Checking HTTP redirect with autoplay'
redirect=$(fetch --write-out '%{redirect_url}' "http://$host/?autoplay=1")
if [[ $redirect != "https://$host/?autoplay=1" ]]; then
  echo "Unexpected redirect to '$redirect'" >&2
  exit 1
fi
