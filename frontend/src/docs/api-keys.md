# API keys

An API key lets a script or build system read, change and publish one project.

## Make one

1. Open the project's page.
2. Under **API keys**, press **New API key** and give it a name, such as `GitHub`.
3. Copy it now. It is shown once.

Send it with each request:

```bash
curl https://panelark.mycompany.com/v1/projects/$PROJECT/check \
  -H "Authorization: Bearer $PANELARK_KEY"
```

## What it can do

| Can | Cannot |
| --- | --- |
| Read and save the draft | Delete the project |
| Check, publish and roll back | Make or remove keys |
| List versions | Reach other projects |

:::warning Never put a key in an app
Anyone can take an app apart and read what is inside. The app needs only the project ID and public key.
:::

## Publish from GitHub

```yaml title=".github/workflows/publish.yml"
name: Publish screens
on: workflow_dispatch
jobs:
  publish:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl --fail -X POST "$URL/v1/projects/$PROJECT/publish" \
            -H "Authorization: Bearer $KEY" -H "Content-Type: application/json" -d '{}'
        env:
          URL: https://panelark.mycompany.com
          PROJECT: plant-shop-x7k2
          KEY: ${{ secrets.PANELARK_KEY }}
```

The server has to be reachable from GitHub, so this is for a server of your own and not for your computer.

## If a key leaks

Remove it on the project page. It stops working at once. Then look at **Versions**: the list shows which key published what.
