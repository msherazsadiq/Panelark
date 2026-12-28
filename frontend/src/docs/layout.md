# Lay out a screen

Screens are made of columns and rows inside each other. This page shows how to get the layout you have in mind.

<!--diagram:tree-->

## Start with columns and rows

A [column](/components/column) places things under each other. A [row](/components/row) places them side by side. Most screens are a column with a few rows in it.

## Space

| You want | Use |
| --- | --- |
| The same space between all children | **Gap** on the container |
| Space around the content | **Padding** on the container |
| More space in one place | A [spacer](/components/spacer) |

All sizes are in dp, so they look the same on every screen density.

## Width and height

| Value | Meaning |
| --- | --- |
| **Fill** | As wide or tall as the container |
| **Fit** (`wrap`) | As big as its content |
| A number | Exactly that many dp |

Containers, pictures and inputs fill the width by themselves. Text, icons, badges and buttons fit their content. Set a button to **Fill** to make it as wide as the screen.

## Share a row

Give children a **weight**. Two children with a weight of 1 each get half. With weights 1 and 2, they get a third and two thirds.

```json
{ "id": "actions", "type": "row", "style": { "gap": 10 }, "children": [
  { "id": "save", "type": "button", "props": { "text": "Save" }, "style": { "weight": 1 } },
  { "id": "buy", "type": "button", "props": { "text": "Buy" }, "style": { "weight": 1 } }
] }
```

## Line things up

- **Align** moves children across: left, middle or right in a column; top, middle or bottom in a row.
- **Spread** moves them along: at the start, middle or end, or pushed apart.

## Put something on top

Use a [stack](/components/stack) for a badge on a picture or text over a photo. It is the only place where x and y work.

:::warning Free positions do not adapt
A label placed 300 dp from the left can fall off a small phone. Pick the nearest corner in **Position**, then move it a little with x and y.
:::

## Things that stay in place

A top bar, bottom tabs and a bottom sheet stay in place when they are directly in the screen. Everything else scrolls.
