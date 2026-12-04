#!/bin/sh
set -eu

manifest="$1"
dest="$2"
mkdir -p "$dest"
tab="$(printf '\t')"

while IFS="$tab" read -r sha size path url; do
  [ -n "$sha" ] || continue
  case "$path" in
    /* | *..* ) echo "refusing unsafe path: $path" >&2; exit 1 ;;
  esac
  case "$url" in
    https://*) ;;
    *) echo "refusing non-https source: $url" >&2; exit 1 ;;
  esac
  target="$dest/$path"
  mkdir -p "$(dirname "$target")"
  attempt=1
  until curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' --tlsv1.2 \
      --retry 3 --retry-delay 5 --connect-timeout 30 --max-time 900 \
      --output "$target.part" "$url"; do
    attempt=$((attempt + 1))
    [ "$attempt" -le 3 ] || { echo "download failed: $url" >&2; exit 1; }
    sleep 10
  done
  actual_size="$(wc -c < "$target.part" | tr -d ' ')"
  if [ "$actual_size" != "$size" ]; then
    echo "size mismatch for $path: expected $size, got $actual_size" >&2
    exit 1
  fi
  echo "$sha  $target.part" | sha256sum -c -s || { echo "checksum mismatch for $path" >&2; exit 1; }
  mv "$target.part" "$target"
  echo "verified $path"
done < "$manifest"

find "$dest" -type f -name '*.part' -exec rm -f {} +
