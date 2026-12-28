# Publish without a server

Design on your own computer, and let any web hosting deliver your screens. Nothing has to run all the time.

## How it works

A published version is one signed file, plus your pictures. Panelark can give you these files with the same addresses its server uses. The app cannot tell the difference, and it checks the signature in the same way.

## 1. Publish and download

1. Press **Publish** in the editor.
2. On the project's page, under **Publish without a server**, press **Download version**.
3. Unzip it. You get a folder `v1`.

```text
v1/projects/plant-shop-x7k2/release
v1/assets/8f1c…
```

The first file has no ending such as `.json`. Keep it like that.

## 2. Put it on a web hosting

Upload `v1` so that it sits directly under your address. Any hosting with HTTPS works, for example GitHub Pages, Amazon S3 with CloudFront, Cloudflare Pages or your own website.

Open the address in a browser to check it:

```text
https://screens.mycompany.com/v1/projects/plant-shop-x7k2/release
```

It has to download or show text that starts with `{"keyId":`.

## 3. Use it in your app

```kotlin
val panelark = PanelarkClient(
    serverUrl = "https://screens.mycompany.com",
    projectId = "plant-shop-x7k2",
    publicKey = "MFkwEwYHKoZI…",
    dataBaseUrl = "https://api.mycompany.com",
)
```

## 4. For each new version

Publish, download, and replace the files. Phones get it the next time the app opens. Upload the pictures first and `release` last, so that no phone sees a screen whose picture is not there yet.

## What is different

| | Your server | Files |
| --- | --- | --- |
| Phones get the new version | At once | After you upload |
| [Installed apps](/docs/app-versions) in the Publish window | Listed | Not listed, because phones do not ask Panelark |
| Preview on a phone | Anywhere | On your Wi-Fi |

:::warning Your computer now holds the key
Only your Panelark can sign versions for this project. Keep a [backup](/docs/backups) of `backend/data`. If it is lost, installed apps stay on the last version until you release a new app.
:::

## Hosting that caches

If phones get a new version late, the hosting keeps an old copy. Set a short cache time for `release`, such as one minute. The files under `v1/assets` never change, so they can be kept forever.
