# Server settings

Every setting is an environment variable.

| Name | If left out | What it does |
| --- | --- | --- |
| `PORT` | `8080` | The port it listens on |
| `HOST` | `0.0.0.0` | The address it listens on |
| `DATABASE_URL` | Built-in database | A PostgreSQL address. Use one for real apps |
| `PANELARK_SECRET` | Made for you while developing | Encrypts signing keys. At least 32 characters. Required when `NODE_ENV=production` |
| `PANELARK_PUBLIC_URL` | Taken from the request | The address people and phones use |
| `PANELARK_SIGNUPS` | `on` | `off` stops new accounts |
| `PANELARK_TRUST_PROXY` | `off` | `on` when it runs behind your own web server |
| `PANELARK_DATA_DIR` | `backend/data` | Where the built-in database and secret are kept |
| `PANELARK_STATIC_DIR` | `frontend/dist` | The built website |

## Limits

| | |
| --- | --- |
| A draft | 5 MB |
| A picture | 5 MB |
| Sign-ups from one address | 20 an hour |
| App versions remembered per project | 200 |

## The built-in database

Without `DATABASE_URL` the server keeps everything in `backend/data`. It is made for trying things on your own computer. It cannot be used by two servers at once.
