# Test your screens

Find mistakes before people do.

## The checker

It runs in the editor, when you publish, and from the command line:

```bash
npm run check -w format -- ./my-project
```

`my-project` holds `app.json` and a `screens` folder, or is one JSON file with both. It exits with 1 when something has to be fixed, so a build system can use it.

```text
Error   products / order
        The arrow goes to "checkout", which does not exist.
        Connect it to another screen, or remove the arrow.  [broken-arrow]
```

## In an app test

Give the client example data and test it like any Compose screen:

```kotlin
@Test
fun showsProducts() {
    compose.setContent {
        PanelarkScreen(testClient, "products")
    }
    compose.waitUntilExactlyOneExists(hasText("Monstera"))
}
```

```kotlin
val testClient = PanelarkClient(serverUrl = "http://localhost:8080", projectId = "…", publicKey = "…") {
    source("products.list", sample(File("products.json").readText()))
}
```

## By hand

1. Open **Preview** and tap through every arrow.
2. Turn on dark mode.
3. On a phone, set the text size to the largest and look again.
4. Turn on airplane mode and open the app.
