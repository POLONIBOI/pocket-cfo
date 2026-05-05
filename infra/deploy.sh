#!/usr/bin/env bash
# Idempotent first-time deploy + redeploy script for Pocket CFO.
# Run as the `deploy` user on the Hetzner box: `bash infra/deploy.sh`
#
# What it does:
#   1. Ensures /opt/pocket-cfo/repo is the latest main
#   2. Installs Node 20 if missing or too old
#   3. npm ci + npm run build
#   4. Installs/updates the systemd unit at /etc/systemd/system/pocket-cfo.service
#   5. Creates the Caddy log file with correct ownership
#   6. Restarts the service
#
# Manual follow-ups (printed at the end):
#   - Append infra/Caddyfile.snippet to /etc/caddy/Caddyfile
#   - sudo systemctl reload caddy
#   - Set DNS A records for pocketcfo.org + www.pocketcfo.org

set -euo pipefail

REPO_URL="https://github.com/POLONIBOI/pocket-cfo.git"
APP_DIR="/opt/pocket-cfo"
REPO_DIR="$APP_DIR/repo"
SERVICE_NAME="pocket-cfo"
SERVICE_FILE="/etc/systemd/system/${SERVICE_NAME}.service"
LOG_FILE="/var/log/caddy/pocketcfo.log"
NODE_MIN_MAJOR=18

echo "==> Ensuring $APP_DIR exists"
sudo mkdir -p "$APP_DIR"
sudo chown -R deploy:deploy "$APP_DIR"

if [ ! -d "$REPO_DIR/.git" ]; then
    echo "==> Cloning repo"
    git clone "$REPO_URL" "$REPO_DIR"
else
    echo "==> Repo present; fetching + fast-forwarding main"
    cd "$REPO_DIR"
    git fetch origin
    git checkout main
    git reset --hard origin/main
fi

# Node version check
need_node_install=false
if command -v node >/dev/null 2>&1; then
    cur=$(node --version 2>&1 | sed 's/^v//' | awk -F. '{print $1}')
    if [ "$cur" -lt "$NODE_MIN_MAJOR" ]; then
        echo "==> Node v$cur installed, need >= $NODE_MIN_MAJOR"
        need_node_install=true
    fi
else
    echo "==> Node not installed"
    need_node_install=true
fi

if [ "$need_node_install" = true ]; then
    echo "==> Installing Node 20 (NodeSource)"
    curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
    sudo apt-get install -y nodejs
fi

cd "$REPO_DIR"
echo "==> Installing deps (npm ci)"
npm ci

echo "==> Building (next build)"
npm run build

echo "==> Installing systemd unit"
sudo cp "$REPO_DIR/infra/pocket-cfo.service" "$SERVICE_FILE"
sudo systemctl daemon-reload
sudo systemctl enable "$SERVICE_NAME"

echo "==> Ensuring Caddy log file exists with correct ownership"
sudo touch "$LOG_FILE"
sudo chown caddy:caddy "$LOG_FILE" 2>/dev/null || sudo chown root:root "$LOG_FILE"

echo "==> Restarting $SERVICE_NAME"
sudo systemctl restart "$SERVICE_NAME"
sleep 2
sudo systemctl --no-pager --lines=15 status "$SERVICE_NAME" || true

echo
echo "============================================================"
echo " Pocket CFO deployment complete (server side)."
echo "============================================================"
echo
echo "Service:    sudo systemctl status pocket-cfo"
echo "Logs:       journalctl -u pocket-cfo -f"
echo "Listens on: 127.0.0.1:3100"
echo
echo "STILL TO DO (one-time):"
echo "  1. Append infra/Caddyfile.snippet to /etc/caddy/Caddyfile"
echo "       sudo nano /etc/caddy/Caddyfile"
echo "       # paste the contents of $REPO_DIR/infra/Caddyfile.snippet at the bottom"
echo "       sudo caddy validate --config /etc/caddy/Caddyfile"
echo "       sudo systemctl reload caddy"
echo
echo "  2. In GoDaddy DNS Manager for pocketcfo.org:"
echo "       A    @     178.104.186.173    (TTL 1 hour)"
echo "       A    www   178.104.186.173    (TTL 1 hour)"
echo
echo "Once DNS resolves, Caddy auto-provisions Let's Encrypt — no extra step."
