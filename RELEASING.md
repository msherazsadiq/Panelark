# Putting Panelark online

One source, two builds:

| | Command | Folder | Who gets it |
| --- | --- | --- | --- |
| **Public website** | `npm run build:site` | `frontend/dist-site` | Everyone, at your domain. Home, documentation, components, legal pages. No editor, no accounts, no server |
| **The app**, the same website with projects and the editor | `npm run build` | `frontend/dist` | People who run Panelark themselves. `npm start` or the Docker image serves it |

## The website on AWS Amplify

`amplify.jsonc` already tells Amplify to build the website and not the app.

1. Open the Amplify console and choose **Deploy from GitHub**.
2. Install Amplify on your GitHub account and choose the `Panelark` repository.
3. Branch: `main`. Root directory: `./`.
4. Check the build settings. Install: `npm ci`. Build: `npm run build:site`. Output: `frontend/dist-site`. If the page suggests something else, change it to these.
5. Add an environment variable: `SITE_URL` = `https://panelark.com`. It adds the sitemap and the pictures for shared links.
6. Choose **Create and Deploy**. After this, every push to `main` updates the website.

### Your domain

1. In the app choose **Domains**, then **Add custom domain**, and enter `panelark.com`.
2. Choose **Amplify managed** to hand the domain's DNS to Amplify, or **Manually managed** to keep it where it is.
3. Add what Amplify shows at the company you bought the domain from. The HTTPS certificate is made for you.

If you use **Amplify managed**, add the Maven Central TXT record in Amplify's DNS, not at the old place.

### Any other hosting

`frontend/dist-site` is plain files. Run `SITE_URL=https://panelark.com npm run build:site` and upload the folder.

## See both on your computer

```bash
npm run dev    # the app, http://localhost:5173
npm run site   # the website, http://localhost:5174
```

## A new version

1. Change `version` in the three `package.json` files, and `frontend/src/docs/release-notes.md`.
2. Run `npm run typecheck && npm test && npm run build && npm run build:site`.
3. Push, then make a release on GitHub with a tag such as `v0.1.0`.

The library has its own steps, in [Panelark-Mobile](https://github.com/msherazsadiq/Panelark-Mobile/blob/main/RELEASING.md).
