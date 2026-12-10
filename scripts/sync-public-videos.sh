#!/usr/bin/env bash
# Sync in an isolated main checkout, so local blog drafts are never included.
set -euo pipefail

repo=$(git -C "$(dirname "$0")" rev-parse --show-toplevel)
env_file=${YOUTUBE_ENV_FILE:-"$repo/.env"}
remote=$(git -C "$repo" remote get-url origin)
sync_dir=$(mktemp -d)
trap 'rm -rf "$sync_dir"' EXIT
git clone --quiet --depth 1 --filter=blob:none --sparse --branch main "$remote" "$sync_dir"
cd "$sync_dir"
git sparse-checkout set scripts data
# --zh-title=ID=中文标题 goes to the title check; everything else to the fetch.
fetch_args=()
title_args=()
for arg in "$@"; do
  case $arg in
    --zh-title=*) title_args+=("$arg") ;;
    *) fetch_args+=("$arg") ;;
  esac
done
node --env-file-if-exists="$env_file" scripts/fetch-youtube-data.js --scheduled ${fetch_args[@]+"${fetch_args[@]}"}
# Every video needs a Chinese title before the catalog reaches main.
node scripts/video-titles-zh.mjs ${title_args[@]+"${title_args[@]}"}
if git diff --quiet -- data/youtube.json data/video-titles-zh.json; then
  echo "Video catalog is current."
  exit 0
fi
git add -- data/youtube.json data/video-titles-zh.json
git commit -m "Refresh public YouTube videos"
git push origin HEAD:main
