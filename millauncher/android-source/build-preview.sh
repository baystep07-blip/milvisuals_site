#!/usr/bin/env bash
set -euo pipefail

if [[ $# != 1 ]]; then
  echo 'Usage: build-preview.sh /path/to/MilLauncher-Preview.apk' >&2
  exit 2
fi

apk_path=$(realpath -m -- "$1")
if [[ -e "$apk_path" ]]; then
  echo 'Choose a new output file to preserve the existing APK.' >&2
  exit 2
fi
patch_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
scratch=$(mktemp -d)
upstream=https://github.com/AngelAuraMC/Amethyst-Android
revision=56194e3d317a407c452dfc243722877bf552cf83

git init "$scratch/engine"
git -C "$scratch/engine" fetch --depth 1 "$upstream.git" "$revision"
git -C "$scratch/engine" checkout --detach FETCH_HEAD
git -C "$scratch/engine" submodule update --init --recursive
git -C "$scratch/engine" apply --check "$patch_dir/millauncher.patch"
git -C "$scratch/engine" apply "$patch_dir/millauncher.patch"
install -D "$patch_dir/../app/icon.png" \
  "$scratch/engine/app_pojavlauncher/src/main/res/drawable-nodpi/mil_launcher_icon.png"

curl --fail --location --silent --show-error "$upstream/releases/download/1.1.7/Amethyst.apk" \
  --output "$scratch/upstream.apk"
printf '%s  %s\n' '6b5579e93f50a62f4d96279683bb447325e5a4de9015deae787eee56c248211f' "$scratch/upstream.apk" |
  sha256sum --check --status
unzip -q "$scratch/upstream.apk" 'assets/components/jre/*' -d "$scratch/runtime"
cp -a "$scratch/runtime/assets/components/jre" "$scratch/engine/app_pojavlauncher/src/main/assets/components/"

echo "Build workspace: $scratch/engine"
cd -- "$scratch/engine"
./gradlew :app_pojavlauncher:assembleDebug --no-daemon
cp -- app_pojavlauncher/build/outputs/apk/debug/app_pojavlauncher-debug.apk "$apk_path"
echo "APK: $apk_path"
