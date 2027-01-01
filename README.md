# Duck Store

[![CI](https://github.com/Nidlow155/duck-api/actions/workflows/ci.yml/badge.svg)](https://github.com/Nidlow155/duck-api/actions/workflows/ci.yml)

An online shop for rubber ducks, in two modules:

- **Warehouse**: list, add, edit and delete ducks (API and web page).
- **Store**: place an order and get its packaging, price and itemized charges (API only).

Built with TypeScript, React, Ant Design, Express, MySQL and Drizzle.

## Getting started

### Just try it

You only need Docker:

```sh
docker compose up --build
```

When the log says the API is listening, open http://localhost:8080. The API documentation is at http://localhost:8080/api/docs.

### Develop

You need Node 22.12 or later and Docker.

```sh
npm install
npm run db:up        # start MySQL and wait until it is ready
npm run db:migrate   # create the tables and add the country rates
npm run db:seed      # add the ducks from the mockup
npm run dev          # start the API and the web app
```

Open http://localhost:5173. The API runs on http://localhost:3000. Both ways of running the app share one database.

### Commands and settings

| Command | Purpose |
|---|---|
| `npm test` | All tests. The API tests need `npm run db:up` and use their own database. |
| `npm run lint` | Lint |
| `npm run build` | Type-check and build |
| `npm run db:down` | Stop MySQL and keep its data |
| `npm run db:reset` | Delete all local data and start again with the seed data |

MySQL uses port 3307 to avoid clashing with a local install. The defaults can be changed with the `PORT`, `APP_PORT`, `MYSQL_PORT`, `DATABASE_URL` and `TEST_DATABASE_URL` environment variables. If you change `MYSQL_PORT`, set both database URLs to match.

## API

**Try it in the browser at http://localhost:3000/api/docs.** (With Docker alone, use port 8080.) The page lists every endpoint and has ready-made orders to send.

| Endpoint | Behavior |
| --- | --- |
| `GET /api/ducks` | Active ducks, highest quantity first |
| `GET /api/ducks/:id` | One duck |
| `POST /api/ducks` | `201` if created, `200` if added to an existing duck |
| `PATCH /api/ducks/:id` | Changes price, quantity or both |
| `DELETE /api/ducks/:id` | Marks the duck as deleted |
| `POST /api/orders` | Places an order |

Errors look like `{ "error": { "code", "message", "details" } }`.

To place an order from the command line:

```sh
curl -X POST http://localhost:3000/api/orders \
  -H 'Content-Type: application/json' \
  -d '{"color":"Red","size":"Large","quantity":200,"country":"USA","shippingMode":"Land"}'
```

```json
{
  "id": 1,
  "color": "Red",
  "size": "Large",
  "quantity": 200,
  "country": "USA",
  "shippingMode": "Land",
  "duckId": 1,
  "unitPrice": 20,
  "packageType": "wood",
  "protections": ["polystyrene_balls"],
  "subtotal": 4000,
  "adjustments": [
    { "type": "discount", "description": "Bulk order (over 100 units)", "amount": -800, "rate": -0.2 },
    { "type": "charge", "description": "Wood package", "amount": 160, "rate": 0.05 },
    { "type": "charge", "description": "Destination: USA", "amount": 604.8, "rate": 0.18 },
    { "type": "charge", "description": "Land shipping ($10 per unit)", "amount": 2000 }
  ],
  "total": 5964.8
}
```

### Retrying an order safely

This is optional: orders work without it. Send an `Idempotency-Key` header with a unique value, such as a UUID, for each new order. Repeating the request with the same key returns the original order with `200` instead of ordering again. Using a key for a different order gets `409`.

## Architecture

```
backend/src/
  modules/warehouse/   ducks
  modules/store/       orders, with packaging/ and pricing/
  docs/                interactive API documentation
  shared/              validation and error handling
  db/                  schema, migrations and seed data
frontend/src/
  pages/  features/ducks/  components/  api/
```

Each backend module has three layers: **routes** handle HTTP, **services** hold the business rules, and **repositories** hold the queries.

### Design patterns

- **Factory** ([package-factory.ts](backend/src/modules/store/packaging/package-factory.ts)): builds a package from the duck size and shipping mode.
- **Strategy** ([protection-strategy.ts](backend/src/modules/store/packaging/protection-strategy.ts)): each shipping mode has its own way of choosing protection.
- **Chain of rules** ([calculate-price.ts](backend/src/modules/store/pricing/calculate-price.ts)): each pricing rule receives the running total and returns the lines it adds. Those lines are the itemized details in the response. A new charge is a new rule in the list.

## Architectural decisions

### Stack

- **Express with a small layered structure.** The API is small, so a larger framework would add more concepts than it saves. Dependencies are passed in by hand in [app.ts](backend/src/app.ts). The cost is that structure and validation are our responsibility.
- **MySQL.** The specification asks for integer IDs, and orders need exact prices and a transaction across two tables. A relational database provides all of these directly.
- **Drizzle.** It gives typed queries and migrations while staying close to SQL. The two most important queries, "insert or add quantity" and the locking read, can be written without leaving it.
- **Ant Design.** The page is a table, a form and a confirmation, which the library already provides with accessibility and validation. The cost is a larger download: about 350 KB compressed, compared with 95 KB for handwritten components.
- **TanStack Query.** It handles loading and error states, and reloads the list after each change, so the table always shows the server's data and order.

### Data

- **The database prevents duplicate ducks.** Checking for a match and then inserting would let two simultaneous requests both insert. Instead, a unique index covers color, size, price and `active_key`, and adding stock is a single statement. `active_key` is a generated column that is `1` for active ducks and `NULL` for deleted ones. MySQL allows repeated `NULL`s in a unique index, so deleted ducks never block new ones.
- **Orders lock the duck they sell.** Checking stock, reducing it and saving the order happen in one transaction that holds a lock on the duck. Simultaneous orders cannot oversell, and a failure changes nothing.
- **Retried orders are not placed twice.** A double click or a dropped connection can send the same order again. With an `Idempotency-Key` header, a unique index guarantees one order per key, even for simultaneous requests. The header is optional, so orders work exactly as specified without it.
- **Orders keep a copy of their details.** The price, packaging and breakdown are saved with the order, so later changes to a duck or a rate do not rewrite history.
- **Limits are checked in three places.** The form checks input for quick feedback, and the API checks it again because requests can skip the form. The database also limits quantity, because repeated adds could each be valid and still build up past the maximum. The API rejects requests over 10 KB and limits the length of free text.
- **The form never corrects numbers silently.** Ant Design's number field can turn -5 into the minimum price without saying so. We turned that off and show an error, because a wrong price that looks valid is worse than a message.
- **The edit form sends only changed fields.** Otherwise, saving a new price would also send back an old quantity and undo any sales made in the meantime.

### Frontend

- **Logic is separate from components.** Requests are in `api/`, loading and saving are in [useDucks.ts](frontend/src/features/ducks/useDucks.ts), and the form's own logic is in [duck-form.utils.ts](frontend/src/features/ducks/duck-form.utils.ts). Those are plain functions, so they are tested without rendering anything.
- **There is no reducer or context of our own.** TanStack Query already stores and shares the server's data, and copying it elsewhere would create two versions to keep in sync. Ant Design manages the form fields. What remains is two `useState` values: which form is open, and dark mode. We would add a reducer if several values had to change together, as in a multi-step checkout, and a context if distant components shared state, such as a shopping cart.
- **Styles are in CSS Modules.** Ant Design does most of the styling, and [theme.ts](frontend/src/theme.ts) sets its colors. The little that is left sits in a CSS file next to each component, where class names cannot clash. Vite supports this without extra tools, so Sass or Tailwind would add more than they save.
- **The table sorts in the browser.** The page already has every duck, so sorting by another column needs no request. Sizes sort from smallest to largest rather than alphabetically. With pagination, sorting would have to move to the API.
- **Dark mode uses Ant Design's theme.** The app starts in light mode, like the mockup, and remembers a change in the browser's local storage. The choice lives in [App.tsx](frontend/src/App.tsx) and is passed down one level, so it does not need a context either.
- **Nothing is memoized.** The table is small, and typing in the form does not render it again because the form keeps its own state. Memoizing would add code without a visible gain. For a list of hundreds of ducks, we would add pagination first, then measure before using `React.memo` and `useCallback`.

### Pricing and packaging

- **Country rates are in a table; the other rates are in code.** Country rates are a list that grows and changes independently of the logic, so they should not need a release. Package and shipping charges have different shapes, such as percentages, flat fees, and per-unit fees with a threshold. They are clearer as code than as configuration.
- **A migration adds the country rates, not the seed script.** The seed is optional sample data. If the rates were part of it, skipping it would silently charge every country the 15% default.
- **Pricing rules do not use the database.** The order service looks up the country rate and passes it in, so every rule can be tested as a plain function.
- **Money is calculated with `decimal.js`.** JavaScript numbers cannot represent most cent values exactly. Each line is rounded to cents, so the lines always add up to the total.

### Accessibility

Ant Design provides labeled form fields, linked error messages and dialogs that keep keyboard focus inside. We added what it does not cover:

- A skip link, page landmarks, a heading structure and a title for each page.
- Navigation made of plain links, because Ant Design's `Menu` uses roles meant for application menus.
- Focus that returns to the button that opened a dialog, or moves to the table heading when a deleted duck's button is gone.
- A delete confirmation that starts on Cancel, and saved and deleted messages that screen readers announce.
- Secondary and placeholder text with WCAG AA contrast, in light and dark mode, and no animations for people who ask for reduced motion.

A component test runs [axe](https://github.com/dequelabs/axe-core) on the list and the form. Automated checks find only some problems, so we also tested with the keyboard and at a width of 320 pixels. The app has not been tested with a screen reader.

### API documentation

- **The Store has no page, so its documentation is interactive.** Reviewers can send example orders and see each price breakdown without writing requests.
- **The documented requests come from the validation schemas.** They are generated from the same code that checks each request, so they cannot disagree. Tests send every example order and check that responses match the documentation.

### Testing

- **API tests use a real MySQL database.** The riskiest behavior is the unique index, the locks and the transactions, which a mock would not exercise. The cost is that the tests need Docker.

### Running and checking

- **One command runs everything.** `docker compose up` builds one image in which Express also serves the web page, so there is no second server or cross-origin setup. It is a demo setup: a real deployment would need a login, HTTPS and its own database passwords.
- **Every push is checked on GitHub.** One job runs the linter, build and tests. Another starts the Docker version from nothing and places an order, so the quick start above is tested too.

## Future work

### Authentication and roles

A real store would not let anyone change its inventory, so this would come first. It is already built and tested on the [`with-auth`](https://github.com/Nidlow155/duck-api/tree/with-auth) branch, with tokens (JWT) in an `httpOnly` cookie, hashed passwords, limits on failed logins, and two roles: staff can add and edit ducks, and only admins can delete them.

We removed it from `master` after trying the app as a reviewer would. The specification does not ask for a login, yet adding, editing and deleting ducks all stopped to ask for one, and direct API calls to those endpoints failed with `401`. Following the specification mattered more than the extra feature.

Until it is added, **do not put this app on a public network**: anyone who can reach it can change the inventory.

To try that branch, stop the running server first. Your data is kept:

```sh
git switch with-auth
npm install
npm run db:migrate   # add the users table
npm run db:seed      # add the demo accounts
npm run dev
```

To go back, stop the server, then run `git switch master`, `npm install` and `npm run dev`.

### Translation for a global audience

The app is in English only. Before deploying it to customers around the world, we would internationalize it:

- **Page text** would move out of the components into translation files, using a library such as `react-i18next`. Ant Design has its own translations for its built-in text, and supports right-to-left languages.
- **Numbers and prices** already use the browser's `Intl` formatting, but with a fixed `en-US` locale. They would follow the user's language instead. Prices would stay in US dollars, because showing other currencies is a separate feature.
- **Colors and sizes** would keep their English values in the database and API. Only the labels people see would be translated.
- **API errors** already include a fixed `code`, such as `INSUFFICIENT_STOCK`, which the page could use to show a translated message.
- **Order charges** have only an English description, such as "Wood package". Each one would need a code as well, so that saved orders can be shown in any language.

### Other improvements

- **Country rate management:** endpoints or a page for changing rates, which now takes a database change.
- **Pagination and filtering** for the duck list, once there are too many ducks for one page.
- **Order history:** orders are saved, but there is no endpoint for reading them.
- **Expiring idempotency keys,** so that old keys do not build up.
- **Screen reader testing,** to confirm what the automated and keyboard checks suggest.

## Assumptions

Where the specification left room for interpretation:

- **Percentages** apply to the running total, in the order the specification lists them.
- **Choosing a duck:** orders do not include a price, but the same color and size can exist at several prices. The order uses the cheapest duck with enough stock for the whole order, and is rejected if there is none.
- **Orders** are saved and reduce stock.
- **Sorting** starts with the highest quantity first, as in the mockup. Clicking a column heading changes it.
- **Deleted ducks** are never restored. Adding a matching duck creates a new record.
- **Editing a price** to match another duck of the same color and size is rejected, rather than merging the two.
- **Price** is stored as `DECIMAL`, not `Double`, because matching ducks by price needs exact values.
- **Limits:** prices go from $0.01 to $99,999.99. A duck or an order can have a quantity of up to 1,000,000. An edit can set a duck's quantity to 0.
- **Countries** can be a name or a two-letter code, in any letter case. Any country without its own rate, including a misspelled one, pays the 15% default.
- **Duck endpoints** are listed under both modules in the specification, and are implemented once.
