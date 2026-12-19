#!/bin/sh
# Puts Moonforge on a Windows machine as an app of its own, from Linux beside it (WSL): moonglass's window, the app's page as a
# folder, and a shortcut in the Start menu. Run it again for a newer version: what was kept in the app stays.
#
#   desktop/windows.sh            into %LOCALAPPDATA%\Programs\Moonforge, with the shortcut
#   desktop/windows.sh --to DIR   into a folder, with no shortcut
#
# It needs moonglass beside this folder, with its window built for Windows (moonglass/desktop/build-windows.sh). Nothing is fetched.
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
kit=$here/../moonglass
window=$kit/desktop/target/windows/moonglass-window
[ -f "$window/moonglass-window.exe" ] || { echo "windows.sh: build the window first: moonglass/desktop/build-windows.sh" >&2; exit 1; }

to=""
[ "${1:-}" = --to ] && to=${2:?--to needs a folder}
menu=""
if [ -z "$to" ]; then
  local=$(cd /mnt/c && cmd.exe /c 'echo %LOCALAPPDATA%' 2>/dev/null | tr -d '\r')
  [ -n "$local" ] || { echo "windows.sh: Windows did not say where its programs go; give a folder with --to." >&2; exit 1; }
  to=$(wslpath "$local")/Programs/Moonforge
  menu=yes
fi

node "$kit/scripts/panel.mjs" page "$here/src" --out "$here/dist/index.html"
node "$here/desktop/pack.mjs" "$here/dist/index.html" "$here/dist/desktop"

mkdir -p "$to/app"
# A program that is open cannot be written over, and need not be where it is the same.
put() { cmp -s "$1" "$2" || cp "$1" "$2" || { echo "windows.sh: close Moonforge and run this again: $(basename "$2") is in use." >&2; exit 1; }; }
put "$window/moonglass-window.exe" "$to/Moonforge.exe"
put "$window/WebView2Loader.dll" "$to/WebView2Loader.dll"
put "$here/desktop/icon.png" "$to/icon.png"
put "$here/desktop/icon.ico" "$to/icon.ico"
for one in "$here"/dist/desktop/*; do put "$one" "$to/app/$(basename "$one")"; done
echo "put into $to"

if [ -n "$menu" ]; then
  MOONFORGE=$(wslpath -w "$to") WSLENV="MOONFORGE${WSLENV:+:$WSLENV}" powershell.exe -NoProfile -NonInteractive -Command '
    $at = $env:MOONFORGE
    $link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath("Programs")) "Moonforge.lnk"))
    $link.TargetPath = Join-Path $at "Moonforge.exe"
    $link.Arguments = "--dist `"$at\app`" --id moonforge --title Moonforge --icon `"$at\icon.png`""
    $link.WorkingDirectory = $at
    $link.IconLocation = Join-Path $at "icon.ico"
    $link.Description = "Write something, run it, see what happened, and understand why."
    $link.Save()
    Write-Output "Moonforge is in the Start menu"' </dev/null | tr -d '\r'
fi
