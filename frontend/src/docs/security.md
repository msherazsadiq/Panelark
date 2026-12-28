# Security

What protects your app and your data, and what you have to do yourself.

## Published versions

- Each project has its own key pair (ECDSA, P-256).
- The private key is encrypted in the database with `PANELARK_SECRET`.
- The app checks the signature over the exact bytes before it reads anything in them.
- It refuses a version for another project, a draft and an older number.

## Screens cannot run code

They are data. The library has a fixed list of components and actions. Links open only `https`, `http`, `mailto` and `tel` addresses. Screens name sources; the app holds the addresses.

## Who can open the editor

- **Without a password**, only the computer it runs on. Requests from the Wi-Fi, through another web server or from another website are refused.
- **With a password**, everyone who knows it. It is required as soon as the server has a public address or runs with `NODE_ENV=production`.
- After the password, a cookie that scripts cannot read keeps a browser in for 30 days. Changing the password signs everyone out.
- Repeated wrong passwords are slowed down.
- API keys are stored as hashes and belong to one project.

Phones only reach published versions, pictures and previews. Those need no password, and never contain a draft unless you share a preview code.

## What you have to do

| Do this | Why |
| --- | --- |
| Use HTTPS | Without it, the password can be read on the way |
| Use a long password | It opens every project. Make one with `openssl rand -base64 18` |
| Protect your own backend | Panelark cannot check who may see which order |
| Keep `PANELARK_SECRET` out of the repository | It opens every signing key |
| Choose who gets the password | A published screen reaches everyone who has your app |

## What is not there yet

Names and roles for people in a team, two-step sign-in, and changing a signing key in installed apps. If you need more than one password, put your company's own sign-in in front of the server, and leave `/v1/projects/*/release`, `/v1/assets/*` and `/v1/preview/*` open for phones.

## Report a problem

Please do not open a public issue. See [Security reports](/security).
