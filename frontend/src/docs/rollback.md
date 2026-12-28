# Go back to an earlier version

If a version has a mistake, put the last good one back.

1. Open the project and press **Versions**.
2. Find the version you want and press **Go back to this**.
3. Confirm.

Phones get it the next time they open the app, the same as any other version.

## It is a new version

Going back from 7 to 5 makes version 8 with the content of 5. Numbers only go up, and a phone refuses a number lower than the one it has. This way nobody can trick a phone into showing an old version.

## Your draft stays

Going back changes what phones show, not what is in the editor. Fix the mistake in the draft, then publish it.

## From a script

```bash
curl -X POST https://panelark.mycompany.com/v1/projects/$PROJECT/rollback \
  -H "Authorization: Bearer $PANELARK_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "to": 5 }'
```
