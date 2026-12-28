# Lists and data

Show products, messages or anything else from your backend.

## 1. Name the source

Open **Data** on the left, press **Add or edit data**, then **Add source**, and enter a name such as `products.list`, and its path. Then press **Example** and paste a real response from your API. The editor draws your screens with it. It is never published.

## 2. Put it on a screen

Select a screen, then click **Add as a list** in **Data**, or click one field. The editor loads the data on that screen and adds the components for you. The next two steps show what it did, so you can also do it by hand.

## Load it by hand

Select the screen. Under **Data**, add `products` and choose `products.list`. The answer is now `data.products` on this screen.

## Show a list by hand

Drag in a [list](/components/list) and choose `data.products` under **Repeat**. Everything inside it is drawn once per item, and `item` is the current one:

```json
{
  "id": "plants", "type": "list",
  "props": { "columns": 2 },
  "repeat": { "items": "data.products", "as": "item", "key": "id" },
  "children": [
    { "id": "name", "type": "text", "props": { "text": "{{ item.name }}" } },
    { "id": "price", "type": "text", "props": { "text": "${{ item.price }}" } }
  ]
}
```

`key` is a field that is different for each item. It helps the phone keep its place when the list changes.

## Show one thing

A details screen loads one item with a param:

```json
"data": { "product": { "source": "products.get", "params": { "id": "{{ params.productId }}" } } }
```

## While it loads, when it is empty, when it fails

Set a text for each on the screen's data. If you leave them out, people see "Loading…", "Nothing here yet." and "This could not be loaded." with a **Try again** button.

## Load it again

Use the action **Reload data**, for example after a form was sent. If it fails, what was on the screen stays.

## If your data has another shape

A list needs an array. If your API answers with `{ "items": [ … ] }`, use `data.products.items`. For anything more, change the shape in the app:

```kotlin
source("products.list", load { api.products().toPanelarkJson() })
```

## Long lists

A list placed directly in the screen draws only what is visible, so thousands of rows are fine. Loading page by page is not supported yet.
