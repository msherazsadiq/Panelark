# Publish

Publishing sends the draft to every installed app, as a new version.

## Before you press it

Press **Publish** and look at the three lists.

| List | What it tells you |
| --- | --- |
| **Ready to publish** | Problems that stop you, and warnings that do not. Click one to go to it |
| **What changes** | Screens that were added, changed or removed since the last version |
| **Installed apps** | Each app version in use, and what it will show |

Write a short note for your team. It appears in the list of versions.

## When people get it

A phone asks when the app opens. If it has the last version it shows that, gets the new one and switches at once, unless the person has already started using the app. Then the new version waits for the next time.

## Two people at once

If someone else changed the draft after you opened the Publish window, the server asks you to check again. It never publishes something you have not seen.

## Where phones get it

From [your own server](/docs/self-host), or from [any web hosting](/docs/static-files) where you put the published files.

## From a build system

Use an [API key](/docs/api-keys) to publish without the editor.

```bash
curl -X POST https://panelark.mycompany.com/v1/projects/$PROJECT/publish \
  -H "Authorization: Bearer $PANELARK_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "note": "New winter offers" }'
```

:::tip Something is wrong
[Go back to an earlier version](/docs/rollback). It takes two clicks.
:::
