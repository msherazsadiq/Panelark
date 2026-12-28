# Screen format

A screen is a JSON file. The editor writes it for you. Use this page when you write or read one yourself.

## A screen

```json title="products.json"
{
  "format": 1,
  "id": "products",
  "title": "Products",
  "params": [],
  "data": {
    "products": { "source": "products.list", "empty": "No plants yet." }
  },
  "state": { "filter": "All" },
  "layout": { "id": "root", "type": "column", "children": [] }
}
```

| Field | Needed | What it is |
| --- | --- | --- |
| `format` | Yes | Always `1` |
| `id` | Yes | Small letters, numbers and `_`. Arrows use it |
| `title` | No | Its name in the editor |
| `params` | No | Names of values that must be passed in |
| `data` | No | What to load, by name |
| `state` | No | Values people can change, with their first value |
| `layout` | Yes | The outermost component, a column |
| `on.screenOpen` | No | Actions to run when it opens |

## Data

| Field | What it is |
| --- | --- |
| `source` | The name your app registered |
| `params` | Values to send with it |
| `loading`, `empty`, `error` | Texts to show |

## A component

| Field | Needed | What it is |
| --- | --- | --- |
| `id` | Yes | Different for each component on the screen |
| `type` | Yes | [Which component](/docs/components) |
| `props` | No | Its settings |
| `style` | No | [How it looks](/docs/styles) |
| `children` | No | Components inside a container |
| `repeat` | No | For lists: `items`, `as` and `key` |
| `bind` | No | For inputs: the state value |
| `showIf` | No | [When to show it](/docs/values#show-if) |
| `on` | No | [Actions](/docs/actions) for `tap` and `change` |
| `fallback` | No | What [older apps](/docs/app-versions) draw instead |

## The app file

```json title="app.json"
{
  "format": 1,
  "id": "plant-shop",
  "name": "Plant shop",
  "start": "welcome",
  "screens": ["welcome", "products", "product_details"],
  "theme": { "colors": { "primary": "#18181B" }, "dark": { "primary": "#FFFFFF" }, "radius": 14 },
  "sources": ["products.list", "products.get"],
  "endpoints": ["order.create"]
}
```

## Help while you type

The repository has JSON schemas in `format/schema`. Point your code editor at them to get suggestions and errors:

```json title=".vscode/settings.json"
{
  "json.schemas": [
    { "fileMatch": ["screens/*.json"], "url": "./format/schema/screen.schema.json" },
    { "fileMatch": ["app.json"], "url": "./format/schema/app.schema.json" }
  ]
}
```
