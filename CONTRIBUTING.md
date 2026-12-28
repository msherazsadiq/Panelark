# Contributing

Thank you for helping.

## Set up

You need Node.js 22.18 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. The editor reloads when you save. The public website is `npm run site`.

## Before you send a pull request

```bash
npm run typecheck
npm test
npm run build && npm run build:site
```

## Rules

- For anything larger than a small fix, open an issue first.
- One change per pull request, with a test. Say what changed and why.
- Screens are data. Never add a way to put code or formulas in one.
- Phones that are already installed must keep working. A new component or setting has to be optional for older apps.
- Text on the website and in the editor is short, plain and says what to do.

## Add a component

1. Describe it in `format/src/catalog.ts`. The editor, the checker and the reference pages follow.
2. Draw it in `frontend/src/editor/ScreenView.tsx`.
3. Add live examples in `frontend/src/docs/examples.ts`.
4. Draw it in the mobile library, in `backend/templates/demo/sdk`. The maintainer copies it into the library's own project.
5. Build it: `cd backend/templates/demo && ./gradlew :androidApp:assembleDebug`.

By sending a pull request you agree that it is licensed under the Apache License 2.0.
