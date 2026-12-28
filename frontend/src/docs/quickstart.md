# Quickstart

Run Panelark on your computer, open the demo app on a phone and change it without building it again. It takes about 20 minutes, most of it Gradle's first download.

<!--diagram:journey-->

## Before you begin

- Node.js 22.18 or newer. Check with `node -v`.
- Android Studio 2025.3 or newer, with an emulator or an Android phone.

## 1. Start the server and the website

```bash title="Terminal"
git clone https://github.com/msherazsadiq/Panelark.git
cd Panelark
npm install
npm run dev
```

Open `http://localhost:5173`. The database is built in, so there is nothing else to install.

## 2. Create a project

1. Choose **Sign in**, then create an account. It is stored on your computer.
2. Press **New project** and keep **Plant shop**. You get three connected screens with example data.
3. Press **Publish**, then **Publish** again. This is version 1.

## 3. Get the demo app

1. Open the project's page and choose **Android app** under **Try it on a phone**.
2. Unzip it and open the folder in Android Studio.
3. Wait for the sync, choose an emulator and press **Run**.

The plant shop opens. Your project ID and public key were already inside the zip.

## 4. Change it

1. In the editor, click the headline and type something else.
2. Press **Publish**.
3. Close the app and open it again.

The new headline is there, and you did not build anything.

:::tip See edits as you make them
Press **Preview** in the editor and scan the code with the phone. The app follows every edit before you publish. See [Preview on a phone](/docs/preview).
:::

## If it did not work

| What you see | What to do |
| --- | --- |
| "The Panelark server could not be reached" | Keep `npm run dev` running. On a real phone, use [your computer's address](/docs/troubleshooting#the-phone-cannot-reach-the-server). |
| "Nothing has been published" | Press Publish in the editor once. |
| Gradle sync fails | Check that Android Studio is 2025.3 or newer. See [Troubleshooting](/docs/troubleshooting). |

## Next

- [Add Panelark to your own app](/docs/install)
- [Show data from your API](/docs/connect-api)
