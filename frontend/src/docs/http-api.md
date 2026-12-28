# HTTP API

The same addresses the editor and the library use. Send and receive JSON.

## Who may ask

Use an [API key](/docs/api-keys): `Authorization: Bearer plk_…`. The addresses for phones need nothing.

## For your scripts

| Request | What it does |
| --- | --- |
| `GET /v1/projects/:id` | The project and its draft |
| `PUT /v1/projects/:id` | Saves the draft. Send `{ "draft": …, "rev": 12 }` |
| `GET /v1/projects/:id/check` | Problems, changes and app versions |
| `POST /v1/projects/:id/publish` | Publishes the draft. Send `{ "note": "…" }` |
| `POST /v1/projects/:id/rollback` | Goes back. Send `{ "to": 5 }` |
| `GET /v1/projects/:id/versions` | All versions |
| `GET /v1/projects/:id/export` | The live version as [files](/docs/static-files), in a zip |

`rev` goes up with each save. If yours is old, the answer is 409 and nothing is overwritten.

```json title="Answer to publish"
{ "version": 8, "publishedAt": "2026-12-28T15:04:05.000Z" }
```

## For phones

| Request | What it does |
| --- | --- |
| `GET /v1/projects/:id/release` | The newest version, signed |
| `GET /v1/preview/:token` | The draft, signed and marked as a draft |
| `GET /v1/assets/:id` | A picture |

```json title="A signed version"
{ "keyId": "9f2c61d0a4be", "payload": "eyJwcm9qZWN0Ijoi…", "signature": "MEUCIQD…" }
```

`payload` is base64 of the exact bytes that were signed. Check `signature` (ECDSA P-256 with SHA-256, DER) over those bytes before you read them.

Send `If-None-Match` with the last `ETag`. The answer is 304 when nothing changed.

## When something is wrong

```json title="Status 422"
{ "error": "has-errors", "message": "2 problems have to be fixed before publishing.", "issues": [ … ] }
```

| Status | Meaning |
| --- | --- |
| 400 | The request is not right |
| 401 | The key or password is wrong or missing |
| 403 | The key may not do this, or the server has no password and you are on another computer |
| 404 | There is nothing there |
| 409 | Someone else changed it first |
| 422 | The draft has problems |
| 429 | Too many tries. Wait |
