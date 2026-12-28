# Connect your API

Show real data from your own backend and send forms to it. The phone talks to it directly.

## Name it twice

A source has the same name in two places:

| Where | What it holds |
| --- | --- |
| **Data** in the editor | The name, and an example answer to design with |
| `PanelarkClient` in your app | The name, and the real address |

So a screen can use only what your app allows.

To get the example, open **Data**, **Add or edit data**, and paste an answer from your API. Or type its address and press **Get example**: your browser asks once and fills it in. That works when the API allows other websites to read it.

```kotlin
PanelarkClient(
    serverUrl = "https://panelark.mycompany.com",
    projectId = "plant-shop-x7k2",
    publicKey = "MFkwEwYHKoZIzj0C…",
    dataBaseUrl = "https://api.mycompany.com",
) {
    source("products.list", get("/products"))
    source("products.get", get("/products/{id}"))
    source("products.search", get("/search"))
    endpoint("order.create", post("/orders"))
    endpoint("order.cancel", delete("/orders/{id}"))
}
```

## Where values go

| Request | `{id}` in the path | Other values |
| --- | --- | --- |
| `get`, `delete` | Filled in | Added to the address: `/search?q=fern` |
| `post`, `put`, `patch` | Filled in | Sent as JSON |

Values in an address are made safe, so an id with a slash or space cannot change the path.

## What your API should return

JSON with a status from 200 to 299. Any other status counts as a failure, and the person sees your error text with **Try again**. An empty answer is fine for endpoints.

## Before the API is ready

```kotlin
source("products.list", sample("""[ { "id": "fern", "name": "Fern", "price": 12 } ]"""))
```

## Use your own code

If you already have a repository class, a database or another HTTP library, use `load`:

```kotlin
source("products.list", load {
    Json.encodeToJsonElement(repository.products())
})

endpoint("order.create", load { values ->
    repository.order(values.getValue("id").jsonPrimitive.content)
    JsonNull
})
```

Throw an exception to report a failure.

## A new API later

A screen that needs a new source works only in app versions that have it. Release the app first, then publish the screen.
