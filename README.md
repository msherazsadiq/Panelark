<p align="center"><img src="docs/images/banner.png" alt="Panelark: server-driven UI you can draw" width="100%"></p>

# Panelark

Design app screens on the web and publish them to the Android and iPhone app people already have, without a new store release.

Your team places components on a canvas, connects screens with arrows and presses Publish. A small library in your app draws the result with native Compose components and fills it with data from your own backend.

![The editor, with three connected screens](docs/images/editor.png)

> Version 0.1. Panelark is new, and the mobile library is not on Maven Central yet.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.18 or newer. There is no account to make and no database to install.

```bash
git clone https://github.com/msherazsadiq/Panelark.git
cd Panelark
npm install
npm run dev
```

1. Open **http://localhost:5173**, press **Projects**, then **New project**. The plant shop is a good start.
2. Double-click a text to change it, then press **Publish**.
3. On the project's page, download the **Android app**. Open it in Android Studio and press **Run**.
4. Change something, publish, and open the app again.

Your work stays in `backend/data` on your computer, and only your computer can open the editor. The full documentation is in the app under **Docs**.

## What it does

- **Design.** Drag 20 components onto real phone screens. Copy ready-made parts from the component pages.
- **Flow.** See each screen as steps: data comes in from your API, and every tap leads to what happens next.
- **Publish.** Every version is checked, numbered and signed. Going back takes two clicks.
- **Old apps.** Before you publish, see what each installed app version will show.
- **Yours.** Runs on your computer, your server, or as signed files on any web hosting.
- **Safe by design.** Screens are data. The app accepts only versions signed with your key, and your customers' data never passes through Panelark.

![The Flow view of a product page](docs/images/flow.png)

## How it fits together

```mermaid
flowchart LR
  E[Web editor] -->|Publish| S[Panelark server]
  S -->|Signed screens| A[Your app with the library]
  A <-->|Data and forms| B[Your own backend]
```

## What is where

| Folder | What it holds |
| --- | --- |
| `format/` | The screen format: types, checker, schemas and samples. Everything else follows it |
| `backend/` | The server: projects, publishing, signing and the HTTP API |
| `backend/templates/demo/` | The demo app people download |
| `frontend/` | The website, documentation and editor |

The library for phones is developed in [Panelark-Mobile](https://github.com/msherazsadiq/Panelark-Mobile). You do not need to clone it: the demo app here already contains it.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Panelark on your computer, at localhost:5173 |
| `npm run site` | The public website, at localhost:5174 |
| `npm test` | All tests |
| `npm run typecheck` | Checks types |
| `npm run build` then `npm start` | Runs everything on port 8080, as on a real server |
| `npm run check -w format -- <folder>` | Checks a project from the command line |

## Run it on a server

```bash
cp .env.example .env   # fill it in
docker compose up -d
```

It listens on port 8080 of the same machine, and opens with the password in `.env`. Put a web server with HTTPS in front of it. The page [Run your own server](frontend/src/docs/self-host.md) has every step.

No server? [Put the published files on any web hosting](frontend/src/docs/static-files.md).

## Help

- Questions and mistakes: [open an issue](https://github.com/msherazsadiq/Panelark/issues)
- Security problems: [report them in private](SECURITY.md)
- Want to help? Read [CONTRIBUTING](CONTRIBUTING.md)

## License

[Apache License 2.0](LICENSE). Free to use, also in commercial apps. The name and logo have [their own rules](TRADEMARKS.md).
