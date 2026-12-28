#!/usr/bin/env bash
# Run from any directory with permission to move the files.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
source_dir="$root/user-data"
target_dir="$root/data"
files=(profiles.json settings.json notifications.json)
for name in "${files[@]}"; do
  [[ -f "$source_dir/$name" ]] || { echo "Missing source: $name" >&2; exit 1; }
  [[ ! -e "$target_dir/$name" ]] || { echo "Destination already exists: $name" >&2; exit 1; }
done
for name in profiles.json.lock settings.json.lock notifications.json.lock; do
  if [[ -e "$source_dir/$name" && -e "$target_dir/$name" ]]; then
    echo "Destination already exists: $name" >&2
    exit 1
  fi
done
for name in "${files[@]}"; do
  mv -- "$source_dir/$name" "$target_dir/$name"
  if [[ -e "$source_dir/$name.lock" ]]; then
    mv -- "$source_dir/$name.lock" "$target_dir/$name.lock"
  fi
done
# Remove the old directory only if it contains no other files.
shopt -s nullglob dotglob
remaining=("$source_dir"/*)
if [[ ${#remaining[@]} -eq 1 && "${remaining[0]}" == "$source_dir/.htaccess" ]]; then
  rm -- "$source_dir/.htaccess"
  rmdir -- "$source_dir"
fi
echo "User JSON files moved to data/."
