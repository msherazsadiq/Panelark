# Run your own server

Panelark is one Node.js program. It serves this website, the editor and your apps.

## What you need

- A small server. One processor and 512 MB of memory are enough to begin.
- PostgreSQL 14 or newer
- A domain name with HTTPS

## With Docker

```bash title="Terminal"
git clone https://github.com/msherazsadiq/Panelark.git
cd Panelark
cp .env.example .env
```

Fill in `.env`:

```ini title=".env"
PANELARK_SECRET=       # openssl rand -hex 32
PANELARK_PUBLIC_URL=https://panelark.mycompany.com
POSTGRES_PASSWORD=     # openssl rand -hex 16
```

```bash title="Terminal"
docker compose up -d
```

It listens on port 8080 of the same machine. Put a web server with HTTPS in front of it.

## Without Docker

```bash title="Terminal"
npm ci
npm run build
NODE_ENV=production \
DATABASE_URL=postgres://user:password@localhost/panelark \
PANELARK_SECRET=… \
PANELARK_PUBLIC_URL=https://panelark.mycompany.com \
npm start
```

Tables are created and updated by themselves when it starts.

## HTTPS

Caddy gets and renews a certificate for you:

```text title="Caddyfile"
panelark.mycompany.com {
    reverse_proxy localhost:8080
}
```

Then set `PANELARK_TRUST_PROXY=on`, so limits count each visitor and not the web server.

## After the first account

New accounts are open by default. Create yours, then turn them off:

```ini
PANELARK_SIGNUPS=off
```

:::warning Keep PANELARK_SECRET safe
Private signing keys are encrypted with it. If you lose it, you cannot publish to apps that are already installed. Read [Backups](/docs/backups) before you go live.
:::
