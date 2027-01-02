# PAW E-commerce Portal

[![Backend](https://github.com/carlos-francisco-pires/paw-ecommerce-portal/actions/workflows/backend.yml/badge.svg?branch=main)](https://github.com/carlos-francisco-pires/paw-ecommerce-portal/actions/workflows/backend.yml?query=branch%3Amain)
[![Frontend](https://github.com/carlos-francisco-pires/paw-ecommerce-portal/actions/workflows/frontend.yml/badge.svg?branch=main)](https://github.com/carlos-francisco-pires/paw-ecommerce-portal/actions/workflows/frontend.yml?query=branch%3Amain)

Full-stack e-commerce web portal for an IT products store, built individually for the **Web Programming (PAW)** course at ESTG – Politécnico do Porto.

The application supports four user roles (customer, store staff, delivery courier and administrator), each with its own area and permissions, and covers the full flow from browsing the catalogue to delivering an order.

> The tag `v1.0-paw` marks the version submitted for the course. Later commits are personal improvements.

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | Angular (zoneless, component state in signals), TypeScript, Angular Material with a custom theme, self-hosted IBM Plex fonts |
| Backend | Node.js, Express |
| Database | MongoDB with Mongoose |
| Authentication | JWT, bcrypt, role-based access control |
| Security | helmet (security headers), express-rate-limit (login/register limits), CORS restricted to the frontend, upload size and type limits |
| Other | Multer (image uploads), Swagger / OpenAPI (API documentation) |

## Features

**Customers**
- Browse the catalogue as a list that shows each product's price, stock (*Em stock*, *Últimas N unidades*, *Esgotado*) and main action; the delivery costs and the cancellation rule are shown above it, and the category chips show how many products each has
- Search by name or EAN from the header, filter by category or *Só com stock* and sort by price or name without reloading the page; add simple products to the cart straight from the list (configurable ones open their page to choose the options)
- Product page with a gallery, the price for the chosen configuration (options are cards that show their extra cost, and the price and its note update at once), the stock left, a quantity that stays between 1 and the stock, the delivery cost of each active method, the cancellation rule and a *Ficha técnica* table when the product has specifications; adding to the cart confirms it with a *Ver carrinho* link
- Tick *Comparar* on up to 5 products of the same category and compare them side by side (the comparison link keeps the products in its address, so it can be reloaded or shared)
- Cart and checkout as one flow in three steps (*Carrinho → Entrega → Confirmar*), with a summary of products, delivery and the total with VAT on every step; going back keeps the choices
- Cart that keeps each product configuration on its own line (with its options and price), with a quantity control that never goes above the available stock and *Remover* with *Desfazer*
- Delivery step with every active method and its cost (home delivery shows the address saved in the profile; login required, and after logging in you return to this step), a review step before confirming, and a confirmation with the order number, the total, the cancellation deadline, what happens next and a link to My Orders
- Follow their orders in *My Orders*: a list (number, date, total and status chip, newest first) with a detail panel that shows a status track (*Registada*, *Confirmada*, *Em preparação*, *Em entrega*, *Entregue*, with the times of registration and confirmation; store pickup skips *Em entrega*), the products, the delivery and the total; on phones the detail goes below the list
- Cancel an order (after confirming in a dialog) while it is pending, or up to 10 minutes after the store confirms it (as long as its preparation has not started); a banner shows the deadline and the minutes left, and the button disappears when the time is up
- View and edit their profile (name, phone and address; the email and account type cannot be changed there) and change their password
- Personal dashboard: number of orders and most purchased products

**Store staff**
- Manage products (with a featured image and up to 3 extra images, plus configurable options and optional specifications through the API), categories and delivery methods
- Search and page through all products; replace a product's images when editing it (the old files are deleted)
- Categories, delivery methods and products still in use cannot be deleted (the API returns 409); delivery methods can be deactivated instead, which hides them from the checkout
- Start on the orders panel (*Encomendas*): counters for orders to confirm, waiting for a courier and in delivery, a low-stock warning (products with 5 or fewer units, each linking to its edit form), and the three best sellers (cancelled orders do not count)
- Filter the orders by status with chips that show their count; each row shows the number, customer, items, date, total, delivery method and a status chip, plus one button for the next step (*Confirmar*, *Preparar*, or *Marcar entregue* for store pickups, after a confirmation dialog); after the click the row shows the new state and its time

**Delivery couriers**
- New courier accounts must be approved by an administrator before they can log in or use any courier endpoint
- See the home-delivery orders that are in preparation and waiting for a courier (store-pickup orders never appear), accept one (one delivery at a time) and mark it as delivered
- Courier dashboard: completed deliveries and the delivery fees earned

**Administrators**
- See all users and approve new courier accounts
- Edit the store settings (name, opening hours and logo), which the header, the staff navigation, the Home page and the browser tab use
- Admin dashboard (number of users and total orders), plus access to all store management features

**Feedback:** every action shows a short in-app notification (green for success, red for errors) that closes by itself, and actions that cannot be undone, such as deleting a product or cancelling an order, ask for confirmation in an in-app dialog. The app never uses the browser's `alert()` or `confirm()` pop-ups.

**Interface:** one visual identity across the app, defined in [`docs/design`](docs/design/README.md): design tokens (colours, type, spacing, radius) as CSS variables in `frontend/src/styles.css`, an Angular Material theme built on them (`frontend/src/material-theme.scss`), and IBM Plex Sans / Mono plus the Material icons served by the app itself, so no request goes to Google Fonts. Customers see a header with the search field, *Encomendas*, their account menu and the cart with its item count; store staff and admins get a dark side navigation on the management pages (`/admin/...`), where *Utilizadores*, *Dados da loja* and the general summary appear only for admins. Every control shows a visible focus ring when using the keyboard.

**Small screens:** at 768 px and below the header keeps the logo, the cart and a menu button, with the search field on its own row; at 960 px and below the staff side navigation becomes a dark top bar with a menu button (both menus close after you pick a page). No page scrolls sideways at 375 px; wide tables (comparison, management screens and dashboards) scroll inside their own container.

**Order lifecycle:** pending → confirmed (by the store) → in preparation (by the store) → out for delivery (accepted by a courier, home deliveries only) → delivered. Store-pickup orders go from in preparation straight to delivered, marked by the store. The customer can cancel while the order is pending or confirmed. The allowed status changes are defined in one place (`backend/utils/orderStatus.js`), and the API answers `409 Conflict` to any other change, for example on a cancelled or delivered order.

**Stock:** stock is reserved with an atomic conditional update, so simultaneous orders can never sell more units than exist. If any item of an order has no stock, the order fails and the stock already reserved for its other items is given back. Cancelling an order restores the stock of every item.

## Screenshots

Taken with the demo data from `npm run seed` (see [Getting started](#getting-started)); the store orders panel also has a few test orders.

| Catalogue | Product page |
|---|---|
| ![Catalogue with delivery costs, category chips, filters and stock messages](docs/screenshots/01-catalogue.png) | ![Product page with gallery, option cards, delivery costs and specifications](docs/screenshots/02-product.png) |
| **Cart** | **Checkout** |
| ![Cart step with the summary](docs/screenshots/03-cart.png) | ![Delivery step with the methods and their costs](docs/screenshots/04-checkout.png) |
| **Customer dashboard** | **Store orders panel** |
| ![Customer dashboard](docs/screenshots/05-customer-dashboard.png) | ![Store orders panel with counters, low stock, status chips, the next action and best sellers](docs/screenshots/06-store-orders.png) |
| **Courier dashboard** | **Administrator dashboard** |
| ![Courier dashboard](docs/screenshots/07-courier-dashboard.png) | ![Administrator dashboard](docs/screenshots/08-admin-dashboard.png) |

## Project structure

```
paw-ecommerce-portal/
├── .github/workflows/  # CI: backend tests, frontend build and tests
├── backend/            # REST API (Node.js + Express)
│   ├── controllers/    # Business logic for each resource
│   ├── middleware/     # JWT authentication, role checks, uploads and the central error handler
│   ├── models/         # Mongoose models (User, Product, Order, ...)
│   ├── routes/         # URL-to-controller mapping, documented with Swagger
│   ├── seed/           # Demo data script and its sample images
│   ├── uploads/        # Product images (not versioned)
│   ├── tests/          # API tests (Node test runner + supertest + in-memory MongoDB)
│   ├── utils/          # Shared rules (allowed order status changes)
│   ├── app.js          # Express app (routes and middleware, no listen)
│   └── server.js       # Connects to MongoDB and starts the app
├── docs/screenshots/   # Images used in this README
└── frontend/           # Angular single-page application
    └── src/app/
        ├── models/       # TypeScript interfaces for the API data (Product, Order, User, ...)
        ├── shop/         # Catalogue, product details, cart, checkout, compare
        ├── client-area/  # Customer profile, orders and dashboard
        ├── admin/        # Store and admin management pages
        ├── delivery/     # Courier pages
        └── auth/         # Login and registration
```

## Getting started

### Prerequisites
- [Node.js](https://nodejs.org/) (LTS) and npm
- A MongoDB database (a local installation on `mongodb://127.0.0.1:27017` or MongoDB Atlas)

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env      # on Windows: copy .env.example .env
```

Fill in the values in `.env` (MongoDB connection string, a JWT secret and, if the frontend does not run on `http://localhost:4200`, `FRONTEND_URL`; `API_PUBLIC_URL` only when the API is not reached at `http://localhost:3000`).

### 2. Load the demo data

```bash
npm run seed              # still inside backend/
```

The seed uses the `MONGO_URI` from `.env` and creates 4 categories, 13 products with images (some configurable, some out of stock), the delivery methods, the store settings and one demo account per role. It prints a summary when it finishes.

- It is safe to run more than once: every run **resets** the categories, products, orders, delivery methods and store settings to the same sample set and recreates the demo accounts. Other user accounts are kept.
- It refuses to run when `NODE_ENV=production` and changes nothing.

### 3. Start the backend

```bash
npm run dev
```

The API runs at `http://localhost:3000` and the interactive documentation is available at `http://localhost:3000/api-docs`.

Errors always come back as JSON with a `message`: invalid data returns `400` (validation errors also list each `campo` and its `mensagem`), duplicate values return `409`, and unexpected errors return `500` with a generic message while the details stay in the server log.

### Run the API tests

```bash
cd backend
npm test
```

The tests use the built-in Node test runner with [supertest](https://github.com/ladjs/supertest) and run against an in-memory MongoDB started by [mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server), so they never read `.env` or touch your database. They cover registration, login, courier approval, role checks, server-side order totals, order privacy and stock changes (placing, failing and cancelling orders). The first run downloads a MongoDB binary (about 100 MB) into the npm cache; after that the suite takes a few seconds.

### 4. Frontend

In a second terminal:

```bash
cd frontend
npm install
npm start
```

Open `http://localhost:4200` in your browser.

### Run the frontend tests

```bash
cd frontend
npm test -- --watch=false
```

The unit tests run with [Vitest](https://vitest.dev/) (already configured by the Angular CLI) in a simulated browser, so they need neither the API nor a real browser. They cover the cart (adding, merging equal configurations, stock limits shared between configurations, removing and undoing a removal, totals and the cart saved in `localStorage`), the checkout rules (summary totals, delivery options and the confirmation texts), the My Orders rules (summary line, status track and cancellation window), the route guards (visitors go to login, wrong roles are blocked, allowed roles get in) and the HTTP interceptor (the token is sent and a `401` logs the user out). Without `--watch=false` the tests rerun on every change.

### Continuous integration

Every push and pull request runs two [GitHub Actions](https://docs.github.com/actions) workflows, shown by the badges at the top of this README:

| Workflow | What it does |
|---|---|
| [Backend](.github/workflows/backend.yml) | `npm ci` and `npm test` in `backend/` (API tests with the in-memory MongoDB) |
| [Frontend](.github/workflows/frontend.yml) | `npm ci`, `ng build` (production configuration) and `ng test --watch=false` in `frontend/` |

The npm packages and the MongoDB test binary are cached between runs. The workflows use a read-only token and no secrets. When a step fails, the commit or pull request shows a red cross; *Details* opens the log of the failing step.

### Configuration per environment

The same code runs locally and on a server; only the configuration changes.

| Where | Local development | Production |
|---|---|---|
| Frontend API address | `src/app/environments/environment.ts` (`http://localhost:3000/api`), used by `npm start` | `environment.prod.ts` (`/api`), swapped in by `ng build` (production configuration) |
| Product images and store logo | Built from the same `apiUrl` (without `/api`) by the `imageUrl` pipe | Same pipe, so they load from the page's own origin |
| Swagger *Try it out* | `http://localhost:3000` | `API_PUBLIC_URL` in the backend environment |
| Allowed frontend origin (CORS) | `http://localhost:4200` | `FRONTEND_URL` in the backend environment |

The production `apiUrl` is relative: the host that serves the frontend must forward `/api` and `/uploads` to the backend (a reverse proxy or a rewrite rule), so no server address is written in the code.

### Demo accounts

> These accounts and passwords exist **only for the demo data** created by `npm run seed`. Never use them on a real deployment.

| Role | Email | Password | Where to start |
|---|---|---|---|
| Customer | `cliente@example.com` | `demo1234` | Browse the catalogue and place an order; *Profile → Dashboard* |
| Store staff | `loja@example.com` | `demo1234` | Manage products and orders; *Profile → Painel de Encomendas* |
| Courier (already approved) | `estafeta@example.com` | `demo1234` | Deliveries assigned to you; *Profile → Dashboard* |
| Administrator | `admin@example.com` | `demo1234` | Users and store settings; *Profile → Dashboard Admin* |

*Profile* is the menu link with your first name (for example *Cliente* for the customer account).

## Future improvements

- [ ] Automated tests for the remaining API routes (products, store, deliveries) and for the frontend components
- [ ] Online demo deployment
- [ ] Redesign each screen with the new visual identity (sign in, management and courier screens: stories US30 and US32–US34), including editing the product specifications in the store screens (US32)
- [ ] Filter, count and paginate the catalogue on the server once it grows past a few hundred products (today the page loads up to 500 products that match the search and filters them in the browser)
- [ ] Deactivate a product (hide it from the shop) instead of only setting its stock to 0 when it is part of orders

## Author

**Carlos Francisco Pires**, Computer Engineering student at ISEP
[LinkedIn](https://www.linkedin.com/in/carlos-francisco-pires)
