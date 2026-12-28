# Security

What protects your app and your data, and what you have to do yourself.

## Published versions

- Each project has its own key pair (ECDSA, P-256).
- The private key is encrypted in the database with `PANELARK_SECRET`.
- The app checks the signature over the exact bytes before it reads anything in them.
- It refuses a version for another project, a draft and an older number.

## Screens cannot run code

They are data. The library has a fixed list of components and actions. Links open only `https`, `http`, `mailto` and `tel` addresses. Screens name sources; the app holds the addresses.

## Accounts

- Passwords are stored as scrypt hashes.
- Sessions use a cookie that scripts cannot read, and last 30 days.
- Repeated wrong passwords are slowed down.
- API keys are stored as hashes and belong to one project.

## What you have to do

| Do this | Why |
| --- | --- |
| Use HTTPS | Without it, passwords can be read on the way |
| Turn sign-ups off | So that only your team has accounts |
| Protect your own backend | Panelark cannot check who may see which order |
| Keep `PANELARK_SECRET` out of the repository | It opens every signing key |
| Review who can publish | A published screen reaches everyone who has your app |

## What is not there yet

Teams with roles, two-step sign-in, changing a signing key in installed apps, and a password reset by email. For now, share a project through one account or an API key.

## Report a problem

Please do not open a public issue. See [Security reports](/security).
