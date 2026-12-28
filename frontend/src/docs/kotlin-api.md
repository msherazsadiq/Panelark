# Kotlin API

Everything public in `com.panelark`.

## PanelarkApp

```kotlin
@Composable
fun PanelarkApp(
    panelark: PanelarkClient,
    modifier: Modifier = Modifier.fillMaxSize(),
    dark: Boolean = isSystemInDarkTheme(),
)
```

The whole app, beginning at its start screen.

## PanelarkScreen

```kotlin
@Composable
fun PanelarkScreen(
    panelark: PanelarkClient,
    screen: String,
    params: Map<String, String> = emptyMap(),
    modifier: Modifier = Modifier.fillMaxSize(),
    dark: Boolean = isSystemInDarkTheme(),
)
```

One screen, inside [your own app](/docs/one-screen).

## PanelarkClient

```kotlin
class PanelarkClient(
    serverUrl: String,
    projectId: String,
    publicKey: String,
    dataBaseUrl: String? = null,
    authHeader: suspend () -> String? = { null },
    previewToken: String? = null,
    setup: PanelarkSetup.() -> Unit = {},
)
```

Throws `IllegalArgumentException` when an address does not start with `https://`. Plain `http://` is accepted only for your own computer and addresses on a local network.

## PanelarkSetup

| Function | What it does |
| --- | --- |
| `source(name, from)` | Data that screens can show |
| `endpoint(name, to)` | Somewhere forms can send to |
| `native(name) { args -> }` | A function a button can call |
| `component(name) { node -> }` | Your own component |
| `onEvent { event -> }` | Hears about updates and problems |

Where data comes from:

| Function | Request |
| --- | --- |
| `get(path)`, `delete(path)` | Extra values go in the address |
| `post(path)`, `put(path)`, `patch(path)` | Extra values are sent as JSON |
| `load { values -> }` | Your own code. Returns a `JsonElement` |
| `sample(json)` | Always the same answer |

## PanelarkNode

| | |
| --- | --- |
| `id`, `type` | From the screen |
| `props` | Settings as a `JsonObject`, lookups filled in |
| `text(name)`, `number(name)` | One setting, or `null` |
| `onTap()` | Runs the tap actions |

## PanelarkEvent

`Updated(version)`, `UpdateRefused(reason)`, `DataFailed(name, reason)`, `UnknownComponent(type, screen)`, `UnknownAction(action, screen)`, `ActionFailed(action, reason)`. See [Watch for problems](/docs/monitoring).
