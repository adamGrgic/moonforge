# Starts a program whose life is tied to that of whoever starts it (decision 0030): sh -c "$(cat held.sh)" held PROGRAM ARGUMENT...
#
# Standard input is a pipe that the starter holds open and never writes to. The system closes it when the starter ends, however it
# ends, kill -9 too. One small process waits for that beside the program, and then ends it: asked first (TERM), and made to (KILL)
# where it is still there five seconds later. The program itself takes this shell's place, so it is the starter's own child, as it
# would be without this, and is told nothing of it.

exec 3<&0 </dev/null

# When the process of a number began: a number is given again to another process once its own has ended, and this tells them apart.
# Nothing where there is none. Linux says it in /proc, and other systems by ps.
began() {
  if said=$(cat "/proc/$1/stat" 2>/dev/null); then
    # What follows the program's name, which may itself hold spaces: the 22nd field of all is the 20th of these.
    set -- ${said##*) }
    echo "${20}"
  else
    ps -o lstart= -p "$1" 2>/dev/null
  fi
}

# In a shell inside a shell, so that the program is not left a child it never started. $$ is the outermost: the program, from exec on.
( (
  trap '' HUP INT QUIT TERM
  was=$(began $$)
  runs() { [ -n "$was" ] && [ "$(began $$)" = "$was" ]; }
  read -r _ <&3
  tries=0
  while runs; do
    [ $tries -ne 0 ] || kill -TERM $$
    [ $tries -lt 50 ] || { kill -KILL $$; break; }
    tries=$((tries + 1))
    sleep 0.1
  done
) >/dev/null 2>&1 & )

exec "$@" 3<&-
