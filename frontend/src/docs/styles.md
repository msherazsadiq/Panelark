# Styles

Styles change size, space, color and position. Every component accepts them.

## Size

| Name | Accepts | What it does |
| --- | --- | --- |
| `width` | `"fill"`, `"wrap"`, number | Width |
| `height` | `"fill"`, `"wrap"`, number | Height |
| `weight` | Number | Share of the free space in a row or column |

## Space

| Name | Accepts | What it does |
| --- | --- | --- |
| `padding` | Number | Space inside, on all sides |
| `paddingX`, `paddingY` | Number | Only the sides, or only top and bottom |
| `gap` | Number | Space between children |

## Color and shape

| Name | Accepts | What it does |
| --- | --- | --- |
| `background` | Color | Behind the component |
| `color` | Color | Text or line color |
| `radius` | Number | Rounded corners |
| `borderColor`, `borderWidth` | Color, number | A line around it |
| `shadow` | `true` | A soft shadow |

A color is a [theme name](/docs/theme) such as `"$primary"`, or `"#RRGGBB"`, or `"#RRGGBBAA"` with transparency.

## Line up children

| Name | Accepts | In a column | In a row |
| --- | --- | --- | --- |
| `align` | `start`, `center`, `end` | Left, middle, right | Top, middle, bottom |
| `justify` | `start`, `center`, `end`, `between` | From top to bottom | From left to right |

## Text

| Name | Accepts |
| --- | --- |
| `fontSize` | Number, in sp |
| `fontWeight` | `regular`, `medium`, `bold` |
| `textAlign` | `start`, `center`, `end` |

## Inside a stack

| Name | Accepts |
| --- | --- |
| `position` | `topStart`, `topCenter`, `topEnd`, `centerStart`, `center`, `centerEnd`, `bottomStart`, `bottomCenter`, `bottomEnd` |
| `x`, `y` | Number, from that position. Can be negative |

Numbers are in dp unless noted.
