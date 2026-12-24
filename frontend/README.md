# PAW E-commerce Portal – Frontend

Angular single-page application of the PAW e-commerce portal: the catalogue, cart and checkout for customers, plus the areas for store staff, couriers and administrators.

For the full project (backend, demo data, demo accounts and screenshots) see the [main README](../README.md).

## Tech stack

- Angular 22 with TypeScript (NgModule-based components)
- Angular Material for the UI components
- Vitest (through the Angular CLI) as the unit test runner

## Requirements

- Node.js (LTS) and npm
- The backend running on `http://localhost:3000` (see the [main README](../README.md#getting-started)). The API address is set in `src/app/environments/environment.ts`.

## Install

```bash
cd frontend
npm install
```

## Run in development

```bash
npm start          # same as: npx ng serve
```

Open `http://localhost:4200`. The app reloads automatically when a source file changes.

The backend only accepts requests from the frontend address configured in its `FRONTEND_URL` (by default `http://localhost:4200`), so keep the default port or update that variable.

## Build

```bash
npm run build      # production build
npx ng build --configuration development
```

The output goes to `dist/frontend/browser/`. It is a static site: any web server can host it, as long as unknown routes fall back to `index.html`.

## Test

```bash
npm test           # same as: npx ng test
```

The test runner is configured, but the project has no unit tests yet. They are planned in the backlog (see *Future improvements* in the main README).

## Folder structure

```
src/app/
├── core/          # Authentication service, HTTP interceptor and route guards
├── environments/  # API address
├── models/        # Interfaces for the API data, based on the Mongoose models
├── shared/        # Navbar
├── shop/          # Catalogue (home), product details, cart, checkout, compare
├── client-area/   # Customer profile, orders, dashboard, change password
├── admin/         # Store staff and administrator pages
├── delivery/      # Courier pages
└── auth/          # Login and registration
```

## Types

Services type every `HttpClient` call with the interfaces in `src/app/models/`, and components use the same interfaces instead of `any`. Import them from the folder index:

```ts
import { Order, Product } from '../models';
```

When an API field changes, update the Mongoose model and the matching interface together.

## Code style

The project uses [Prettier](https://prettier.io/) (configured in `.prettierrc`):

```bash
npx prettier --write src
```
