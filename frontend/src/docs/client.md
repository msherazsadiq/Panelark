# Set up the client

The client tells the library which project to show and where your data comes from. Make one and keep it for as long as the app runs.

## The smallest setup

```kotlin title="MainActivity.kt"
val panelark = PanelarkClient(
    serverUrl = "https://panelark.mycompany.com",
    projectId = "plant-shop-x7k2",
    publicKey = "MFkwEwYHKoZIzj0C…",
    dataBaseUrl = "https://api.mycompany.com",
) {
    source("products.list", get("/products"))
    source("products.get", get("/products/{id}"))
    endpoint("order.create", post("/orders"))
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { PanelarkApp(panelark) }
    }
}
```

Your project's page has this code with your own values filled in.

## The values

| Name | What it is |
| --- | --- |
| `serverUrl` | Your Panelark server |
| `projectId` | From the project page |
| `publicKey` | From the project page. Every version is checked with it |
| `dataBaseUrl` | Your own backend. Needed for `get`, `post` and the others |
| `authHeader` | Returns the `Authorization` header for your backend |

The project ID and public key are safe to put in an app. An [API key](/docs/api-keys) is not.

## Signed-in people

```kotlin
PanelarkClient(
    …,
    authHeader = { session.token?.let { "Bearer $it" } },
)
```

It is called before each request to your backend, so a new token is used at once. It is never sent to the Panelark server.

## Keep one client

:::warning Do not make it inside a composable
A client made inside a composable is made again each time the screen redraws. Put it in your `Application`, a top-level `val` or your dependency injection.
:::
