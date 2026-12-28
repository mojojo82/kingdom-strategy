#!/usr/bin/env bash
# 28 Dec 2026: Google's per-minute limit made firebase deploy skip functions while still ending "successfully" (soSync stayed old).
# Reads the deploy log, deploys the skipped functions again (they are the ones without a "Successful" line), and fails if any are still left.
set -o pipefail; LOG="${1:-ci-out/deploy.log}"
clean() { sed 's/\x1b\[[0-9;]*m//g' "$LOG"; }
missing() { comm -23 <(clean | grep -oE '(updating|creating) Node\.js [0-9]+ \(2nd Gen\) function [A-Za-z0-9_]+' | awk '{print $NF}' | sort -u) <(clean | grep -oE 'functions\[[A-Za-z0-9_]+\([a-z0-9-]+\)\] Successful' | sed -E 's/functions\[([A-Za-z0-9_]+).*/\1/' | sort -u); }
[ "$2" = "--list" ] && { missing; exit 0; }
[ "$(clean | grep -cE "Successful (update|create)|Deploy complete")" -gt 0 ] || { echo "::error::the deploy failed before it reached the functions"; exit 1; }
for try in 1 2 3 4; do
  M=$(missing); [ -z "$M" ] && { echo "ALL FUNCTIONS DEPLOYED" | tee -a "$LOG"; exit 0; }
  echo "== skipped by the last deploy (try $try): $(echo $M)" | tee -a "$LOG"; sleep 75
  npx -y firebase-tools@13 deploy --only "$(echo "$M" | sed 's/^/functions:/' | paste -sd, -)" --project kingdom-strategy --non-interactive --force 2>&1 | tee -a "$LOG"
done
M=$(missing); [ -z "$M" ] && { echo "ALL FUNCTIONS DEPLOYED" | tee -a "$LOG"; exit 0; }
echo "::error::NOT DEPLOYED: $(echo $M)"; exit 1
