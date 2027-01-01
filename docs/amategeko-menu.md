# The menu (`amategeko/menu.js`)

Home and Search, then categories that open and close. What the learner opened stays open on that device (`amg_menu_open`); the category of the page on the screen is open and marked.

## Add a page
One row in the category it belongs to, in `MENU` at the top of `menu.js`:

    { id: 'voice', ic: 'volume', go: 'voice', t: ['Ijwi', 'Voice', 'Voix'] }

`go` is the page in `VIEWS`. Leave `t` out to use the title of the page. `ic` is a name from `icons.js`. Then run `stamp.py` and `tests/amategeko/menu.test.js`: it fails when a page in `VIEWS` is not in the menu.

## Parts of a page
`at` opens one part of a page: `{ id: 'kigali', go: 'academy', at: 'world' }`.

| Page | `at` | Where the parts are |
|---|---|---|
| `academy` | a name in `PAGE` (academy.js) | `Academy.at()` |
| `sim` | a topic in `TOPIC` (simview.js); every simulation belongs to one | `SimView.at()` |
| `play` | a section in `SECT` (play.js) | `Play.at()` |

A new vehicle or a new starting place in Kigali needs no row: it appears on "Drive in Kigali".

On computers and tablets the menu is a strip of icons until it is asked for. A touch on the icon of a category opens the menu and the category.
