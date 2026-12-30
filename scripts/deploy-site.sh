#!/bin/bash
# Copies the built site/ folder to the web server with rsync.
# Usage: scripts/deploy-site.sh user@host:/path/        (dry run, changes nothing)
#        scripts/deploy-site.sh user@host:/path/ --yes  (really copies and deletes)
# Anything after -- goes to ssh, for the dry run and the real one:
#        scripts/deploy-site.sh user@host:/path/ -- -p 2222 -i ~/.ssh/my_key
#        scripts/deploy-site.sh user@host:/path/ --yes -- -p 2222 -i ~/.ssh/my_key
# Example path: /var/www/localhost/htdocs/ben/CapstoneProject/
set -euo pipefail

usage() {
  echo "Usage: $0 user@host:/path/ [--yes] [-- ssh options]" >&2
  exit 2
}
[ $# -ge 1 ] || usage
DEST="$1"
case "$DEST" in *:*) ;; *) echo "The destination must look like user@host:/path/" >&2; exit 2;; esac
case "$DEST" in */) ;; *) DEST="$DEST/";; esac
shift
REAL=no
if [ "${1:-}" = "--yes" ]; then REAL=yes; shift; fi
if [ $# -gt 0 ]; then
  [ "$1" = "--" ] && [ $# -gt 1 ] || usage
  shift
fi

cd "$(dirname "$0")/.."
command -v rsync >/dev/null || { echo "rsync is not installed." >&2; exit 1; }
node scripts/build-site.mjs

# rsync splits its ssh command at spaces, so the options go in a small temporary script that keeps each one whole.
# With no options this is plain ssh.
SSH_RUN="$(mktemp)"
trap 'rm -f "$SSH_RUN"' EXIT
{
  echo '#!/bin/bash'
  printf 'exec ssh'
  for option in ${1+"$@"}; do printf ' %q' "$option"; done
  echo ' "$@"'
} > "$SSH_RUN"
chmod 700 "$SSH_RUN"

echo
echo "From: $(pwd)/site/"
echo "To:   $DEST"
if [ $# -gt 0 ]; then echo "ssh:  $*"; fi
echo "Files on the server that are not in site/ will be DELETED."
echo

echo "How to read the list below:"
echo "  >f+++++++++  a new file is copied to the server"
echo "  >f.st......  a changed file is copied (the letters say what differs)"
echo "  .f           the file is the same, so it is skipped"
echo "  *deleting    the file is removed from the server"
echo

if [ "$REAL" = yes ]; then
  rsync -e "$SSH_RUN" -avv --itemize-changes --stats --delete site/ "$DEST"
  echo
  echo "Done. Now check that .git/config on the site answers 404."
else
  rsync -e "$SSH_RUN" -avvn --itemize-changes --stats --delete site/ "$DEST"
  echo
  echo "That was a dry run. Nothing changed. Add --yes to do it for real."
fi
