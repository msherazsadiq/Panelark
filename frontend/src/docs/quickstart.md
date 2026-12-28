# Quickstart

Run Panelark on your computer, open the demo app on a phone and change it without building it again. It takes about 20 minutes, most of it Gradle's first download.

<!--diagram:journey-->

## Before you begin

| You need | Check it |
| --- | --- |
| [Node.js](https://nodejs.org) 22.18 or newer | `node -v` |
| [Git](https://git-scm.com), or the [zip](https://github.com/msherazsadiq/Panelark/archive/refs/heads/main.zip) | `git --version` |
| [Android Studio](https://developer.android.com/studio) 2025.3 or newer, with an emulator or a phone | **About** in its menu |

It works on Mac, Windows and Linux. You do not need an account, a database or a server.

## 1. Start Panelark

```bash title="Terminal"
git clone https://github.com/msherazsadiq/Panelark.git
cd Panelark
npm install
npm run dev
```

Wait for the line `Panelark is running`, then open [localhost:5173](http://localhost:5173). Keep the terminal open: closing it stops Panelark. Next time you need only the last line, `npm run dev`.

:::note Where your work is
Everything you make is saved in the folder `backend/data` on your computer. Only this computer can open the editor.
:::

## 2. Create a project

1. Press **Projects** at the top right, then **New project**. Keep **Plant shop** and press **Create project**. The editor opens with three connected screens and example data.
2. Press **Publish**, then **Publish** again. This is version 1.

## 3. Get the demo app

1. Press the bird at the top left to go to the project's page.
2. Under **Try it on a phone**, choose **Android app**.
3. Unzip it. Keep the folder somewhere without spaces in its path.
4. In Android Studio choose **File**, **Open**, and pick the folder. Wait for the sync to finish.
5. Choose **androidApp** and an emulator at the top, then press **Run**.
6. If Android asks about devices nearby, press **Allow**. Your computer is one of them.

The plant shop opens. Your project ID and public key were already inside the zip.

## 4. Change it

1. In the editor, double-click the headline and type something else.
2. Press **Publish**, twice.
3. Close the app fully and open it again.

The new headline is there, and you did not build anything.

:::tip See edits as you make them
Press **Preview** in the editor and scan the code with the phone. The app follows every edit before you publish. See [Preview on a phone](/docs/preview).
:::

## If it did not work

| What you see | What to do |
| --- | --- |
| `npm` is not found | Install Node.js, then open a new terminal |
| "Panelark is not running" | Run `npm run dev` again and keep that terminal open |
| "The Panelark server could not be reached" on a real phone | Use [your computer's address](/docs/troubleshooting#the-phone-cannot-reach-the-server) |
| "Nothing has been published" | Press Publish in the editor once |
| Gradle sync fails | Check that Android Studio is 2025.3 or newer. See [Troubleshooting](/docs/troubleshooting) |

## Next

1. [Add the library to your own app](/docs/install)
2. [Show data from your API](/docs/connect-api)
3. Before you release: [run your own server](/docs/self-host), or [use plain web hosting](/docs/static-files)
