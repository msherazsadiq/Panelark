# Run your own server

Your computer is enough to design and test. When real people use your app, or a team works together, put Panelark on a server.

## Which way fits you?

| | Your computer | Your computer and web hosting | Your own server |
| --- | --- | --- | --- |
| Good for | Trying it, designing | Live apps, one designer | Live apps, a team |
| Phones get screens | On your Wi-Fi | Anywhere | Anywhere |
| Cost | Nothing | Often nothing | A small server |
| How | [Quickstart](/docs/quickstart) | [Publish as files](/docs/static-files) | This page |

## What you need

- A small server with Linux. One processor and 1 GB of memory are enough to begin.
- [Docker](https://docs.docker.com/engine/install/) on it
- A domain name that points to it

## 1. Get Panelark

```bash title="On the server"
git clone https://github.com/msherazsadiq/Panelark.git
cd Panelark
cp .env.example .env
```

## 2. Fill in `.env`

```ini title=".env"
PANELARK_SECRET=       # openssl rand -hex 32
PANELARK_PASSWORD=     # openssl rand -base64 18
POSTGRES_PASSWORD=     # openssl rand -hex 16
PANELARK_PUBLIC_URL=https://panelark.mycompany.com
PANELARK_TRUST_PROXY=on
```

Run each command after the `#` and paste what it prints. `PANELARK_PASSWORD` opens the editor.

:::warning Keep PANELARK_SECRET safe
Your signing keys are encrypted with it. If you lose it, you cannot publish to apps that are already installed. Put a copy in a password manager, and read [Backups](/docs/backups).
:::

## 3. Start it

```bash title="On the server"
docker compose up -d
```

The first start builds everything and takes a few minutes. Panelark then listens on port 8080 of the server itself, so nobody outside reaches it yet.

## 4. Add HTTPS

[Caddy](https://caddyserver.com/docs/install) gets a certificate and renews it for you.

```text title="/etc/caddy/Caddyfile"
panelark.mycompany.com {
    reverse_proxy localhost:8080
}
```

```bash title="On the server"
sudo systemctl reload caddy
```

Open `https://panelark.mycompany.com` and enter the password.

## 5. Point your app at it

Use the new address as `serverUrl`, and copy the project ID and public key from the project's page **on this server**. Projects you made on your computer can be moved: press **Download the project** there, and choose **From a file** here.

## Update

```bash title="On the server"
git pull
docker compose up -d --build
```

The database updates itself. [Back up](/docs/backups) first.

## Without Docker

You need Node.js 22.18 or newer and PostgreSQL 14 or newer.

```bash title="Terminal"
npm ci
npm run build
NODE_ENV=production \
DATABASE_URL=postgres://user:password@localhost/panelark \
PANELARK_SECRET=… \
PANELARK_PASSWORD=… \
PANELARK_PUBLIC_URL=https://panelark.mycompany.com \
PANELARK_TRUST_PROXY=on \
npm start
```

## Before you go live

- [ ] The address starts with `https://`
- [ ] The secret and the password are in a password manager
- [ ] A [backup](/docs/backups) runs every night, and you have restored one once
- [ ] Only people who may publish know the password
