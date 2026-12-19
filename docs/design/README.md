# New interface – design reference

This folder holds the reference for epic **EP08 - New Interface** (milestone *v2.1 New interface*): one image per prototype screen and the design tokens that every story uses.

## Direction

A technical spec sheet: paper background, ink text, thin rules and one green for the main action. Information comes first. Each row shows price, stock and delivery cost, and the screens avoid decoration. It keeps Angular Material and changes only the theme and the layout.

Principles:

- One main action per screen, in green. Secondary actions are outlined or plain links.
- Every action gives feedback, such as a notification, a new state with its time, or an error that says what to do.
- Costs appear early: the delivery cost shows in the catalogue, on the product page and in every checkout step.
- Destructive actions ask for confirmation or offer *Desfazer*.
- Texts are in European Portuguese, with formats like 12,50 €, 19/12/2026 and 14:30.

## Tokens

### Colour

| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#F6F7F5` | Page background |
| `--surface` | `#FFFFFF` | Panels, tables, cards |
| `--ink` | `#18201E` | Main text, staff sidebar background |
| `--ink-2` | `#3D4845` | Strong secondary text |
| `--muted` | `#56615E` | Secondary text, labels |
| `--rule` | `#D5DBD8` | Panel borders |
| `--rule-soft` | `#E6EAE8` | Row separators |
| `--field` | `#B9C2BE` | Input borders |
| `--primary` | `#0B6B57` | Main action, links, positive states |
| `--primary-hover` | `#08543F` | Hover and pressed |
| `--primary-soft` | `#EAF4F1` | Selected rows and chips |
| `--warn` | `#8A5200` on `#FDF3E1` | Low stock, waiting states, deadlines |
| `--error` | `#B3261E` | Errors, out of stock, delete |
| `--accent-dark` | `#5FC4A8` | Accent on the dark sidebar |

All text colours meet WCAG AA on their backgrounds.

### Type

- **IBM Plex Sans** for everything, with `font-variant-numeric: tabular-nums` so that prices line up.
- **IBM Plex Mono** only for codes, such as EAN and order numbers (`#852B90`).
- Scale: 13 / 14 / 16 / 20 / 28 px. Weights: 400 for text, 600 for labels and buttons, 700 for titles and prices.
- Self-host the fonts (OFL licence). Do not load them from Google Fonts.

### Space, shape and motion

- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 px.
- Radius: 6 px for buttons and fields, 8 px for panels, 13 px for status chips.
- Panels have a 1 px `--rule` border and no shadow.
- Transitions last 150–250 ms and run only in response to an action.
- Touch targets are at least 44 px on phone screens.

## Screens

| Screen | Image | Story |
| --- | --- | --- |
| Catalogue | [01-catalogue.png](01-catalogue.png) | US25, US26 |
| Product page | [02-product.png](02-product.png) | US27 |
| Cart and checkout | [03-cart-checkout.png](03-cart-checkout.png) | US28 |
| My orders | [04-my-orders.png](04-my-orders.png) | US29 |
| Sign in and registration | [05-login-register.png](05-login-register.png) | US30 |
| Store orders panel | [06-store-orders.png](06-store-orders.png) | US25, US31 |
| Products and categories | [07-manage-products.png](07-manage-products.png) | US32, US35 |
| Users, delivery methods and store details | [08-admin.png](08-admin.png) | US33 |
| Courier (phone, 390 px) | [09-courier-mobile.png](09-courier-mobile.png) | US34, US36 |

![Catalogue](01-catalogue.png)
![Product page](02-product.png)
![Cart and checkout](03-cart-checkout.png)
![My orders](04-my-orders.png)
![Sign in](05-login-register.png)
![Store orders panel](06-store-orders.png)
![Products and categories](07-manage-products.png)
![Admin](08-admin.png)
![Courier](09-courier-mobile.png)

## Material components

| Prototype element | Angular Material |
| --- | --- |
| Category and status chips | `mat-chip-listbox` / `mat-chip-option` |
| Orders, products and users tables | `mat-table` |
| Checkout steps | `mat-stepper` (linear) |
| Option cards and delivery choice | `mat-radio-group` with custom card styling |
| Sort and category fields | `mat-select` |
| Tabs (sign in, products, admin) | `mat-tab-group` or `mat-tab-nav-bar` with routes |
| Confirmation before cancel or delete | the shared `confirm-dialog` (MatDialog) |
| *Adicionado ao carrinho*, *Desfazer* | the shared notification service (MatSnackBar) |
| Active switch for delivery methods | `mat-slide-toggle` |

The images come from an interactive prototype. Use the images in this folder as the reference for spacing and layout, and the tokens above for exact values.
