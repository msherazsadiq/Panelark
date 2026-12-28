# Backups

Two things have to be kept: the database and the secret.

## Why the secret matters

Installed apps accept only versions signed with your project's private key. That key is in the database, encrypted with `PANELARK_SECRET`. With only one of the two, you cannot publish to those apps. The only way out would be a new project and a new release in the store.

:::warning Keep them apart
Store the secret in a password manager, not beside the database backup. Someone with both can sign versions as you.
:::

## Back up

```bash title="PostgreSQL" tab="PostgreSQL"
pg_dump "$DATABASE_URL" --format=custom --file=panelark-$(date +%F).dump
```

```bash title="Docker" tab="Docker"
docker compose exec -T db pg_dump -U panelark --format=custom panelark > panelark-$(date +%F).dump
```

```bash title="Built-in database" tab="Built in"
# Stop the server first.
tar -czf panelark-$(date +%F).tar.gz backend/data
```

Run it every night. Keep a copy somewhere other than the server.

## Restore

```bash
createdb panelark
pg_restore --dbname=panelark --no-owner panelark-2026-12-28.dump
```

Start the server with the same `PANELARK_SECRET`.

## Try it once

1. Restore into an empty database on your computer.
2. Start Panelark with it and the secret.
3. Publish a project. If that works, the backup is good.
