# Deploying Pocket CFO to pocketcfo.org

Target: the existing Hetzner box at `178.104.186.173` (the dunes server). Caddy fronts public traffic, Pocket CFO runs as a systemd service on `127.0.0.1:3100`. Total downtime per deploy: < 5 seconds.

## One-time setup

### 1. SSH in and run the deploy script

```bash
ssh deploy@178.104.186.173

# Bootstrap: clone repo + run the idempotent deploy
sudo mkdir -p /opt/pocket-cfo && sudo chown -R deploy:deploy /opt/pocket-cfo
git clone https://github.com/POLONIBOI/pocket-cfo.git /opt/pocket-cfo/repo
bash /opt/pocket-cfo/repo/infra/deploy.sh
```

The script:
- installs Node 20 if missing
- runs `npm ci && npm run build`
- installs the systemd unit at `/etc/systemd/system/pocket-cfo.service`
- enables + starts the service
- creates `/var/log/caddy/pocketcfo.log` with the right owner

When it finishes, `curl -I http://127.0.0.1:3100` should return `HTTP/1.1 200 OK`.

### 2. Wire up Caddy

Append the contents of [`infra/Caddyfile.snippet`](infra/Caddyfile.snippet) to `/etc/caddy/Caddyfile`, then:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Caddy will auto-provision a Let's Encrypt certificate the first time DNS points at it.

### 3. Set GoDaddy DNS

In **GoDaddy → My Products → pocketcfo.org → DNS Manager**, add:

| Type | Name | Value | TTL |
|---|---|---|---|
| A | @ | 178.104.186.173 | 1 hour |
| A | www | 178.104.186.173 | 1 hour |

Delete or "park" any GoDaddy parking-page A records first (they're usually pointed at GoDaddy's IPs by default).

DNS typically propagates in **5–30 minutes**. Verify:

```bash
dig +short pocketcfo.org      # should return 178.104.186.173
dig +short www.pocketcfo.org  # same
```

Once DNS resolves, hit `https://pocketcfo.org` — Caddy negotiates the TLS cert silently and the site is live.

---

## Future deploys

Every push to `main` is just:

```bash
ssh deploy@178.104.186.173
bash /opt/pocket-cfo/repo/infra/deploy.sh
```

The script is idempotent — pulls the latest, rebuilds, restarts. No DNS or Caddy steps needed unless the domain or port changes.

---

## Rollback

```bash
cd /opt/pocket-cfo/repo
git log --oneline -10           # find the commit hash to roll back to
git reset --hard <commit-hash>
npm ci && npm run build
sudo systemctl restart pocket-cfo
```

---

## Troubleshooting

**Service won't start** — `sudo journalctl -u pocket-cfo -n 50 --no-pager` shows the error. Most common: Node binary path differs from `/usr/bin/node` (edit `infra/pocket-cfo.service` and run `sudo systemctl daemon-reload && sudo systemctl restart pocket-cfo`).

**Caddy says "obtaining certificate"** — DNS isn't pointing at the box yet. Confirm with `dig +short pocketcfo.org`. Caddy retries; no manual fix needed once DNS resolves.

**`/var/log/caddy/pocketcfo.log` permission errors** — `sudo chown caddy:caddy /var/log/caddy/pocketcfo.log` (the user might be different on this box; check with `ps aux | grep caddy`).

**Need to change port** — edit `ExecStart=` in [`infra/pocket-cfo.service`](infra/pocket-cfo.service) and the `reverse_proxy` line in [`infra/Caddyfile.snippet`](infra/Caddyfile.snippet), redeploy, reload Caddy.

---

## What's running where

| Component | Where | Port |
|---|---|---|
| Pocket CFO (Next.js) | systemd `pocket-cfo.service` on `deploy@178.104.186.173` | `127.0.0.1:3100` |
| Caddy (TLS + reverse proxy) | `caddy.service`, system-wide | 80, 443 |
| Repo | `/opt/pocket-cfo/repo` | — |
| Logs | `journalctl -u pocket-cfo` (app), `/var/log/caddy/pocketcfo.log` (access) | — |
