#!/bin/sh
# Puts Moonforge on a Windows machine as an app of its own, from Linux beside it (WSL): moonglass's window, and a shortcut in the
# Start menu that starts Moonforge's server here, where an agent's programs are, and opens the window on it. The build carries the
# Mythwright its programs and its agent run in, put beside the server as it starts (decision 0023), so no Mythwright need be installed
# where it runs. Run it again for a newer version, with the app closed: what was made in it stays.
#
#   desktop/windows.sh            into %LOCALAPPDATA%\Programs\Moonforge, with the shortcut
#   desktop/windows.sh --to DIR   the window alone into a folder, with the page beside it: no server, so no agent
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
  # Asked for by name, so the Moonforge used here is this checkout's from now on, whichever it was built from before.
  "$here/moonforge" build --replace
  # A newer page is there the next time it is opened. Only a newer server, or a newer Mythwright carried, has the one that runs
  # stopped, which the app open on it would notice.
  kept=${MOONFORGE_DATA:-${XDG_DATA_HOME:-$HOME/.local/share}/moonforge}
  carried=${MOONFORGE_CARRIED:-$here/dist/mythwright}
  { cmp -s "$here/server/target/release/moonforge-server" "$kept/server" && { [ ! -f "$carried/carried.toml" ] || cmp -s "$carried/carried.toml" "$kept/mythwright/carried.toml"; }; } || "$here/moonforge" stop >/dev/null 2>&1 || true
  # Started with no console of its own (0 is a window nobody sees), and held until the window closes. What goes wrong is said.
  {
    printf 'code = CreateObject("WScript.Shell").Run("wsl.exe -d %s --exec /bin/sh ""%s/moonforge"" window", 0, True)\r\n' "$WSL_DISTRO_NAME" "$here"
    printf 'If code <> 0 Then MsgBox "Moonforge could not open (" & code & "). In a Linux terminal, this says why:" & vbCrLf & vbCrLf & "%s/moonforge window", 48, "Moonforge"\r\n' "$here"
  } >"$to/Moonforge.vbs"
  MOONFORGE=$(wslpath -w "$to") WSLENV="MOONFORGE${WSLENV:+:$WSLENV}" powershell.exe -NoProfile -NonInteractive -Command '
    $at = $env:MOONFORGE
    $menu = [Environment]::GetFolderPath("Programs")
    # Kept for whoever had it under the name it had before (decision 0019): that shortcut ran a command that is gone, so it is taken
    # out of the Start menu, and this one is there in its place. Its folder is left, for whoever had it to remove.
    Remove-Item -LiteralPath (Join-Path $menu "Pluto.lnk") -ErrorAction SilentlyContinue
    $link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $menu "Moonforge.lnk"))
    $link.TargetPath = "wscript.exe"
    $link.Arguments = "`"$at\Moonforge.vbs`""
    $link.WorkingDirectory = $at
    $link.IconLocation = Join-Path $at "icon.ico"
    $link.Description = "Write something, run it, see what happened, and understand why."
    $link.Save()
    Write-Output "Moonforge is in the Start menu"' </dev/null | tr -d '\r'
fi
