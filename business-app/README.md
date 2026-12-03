# Business app

Next.js App Router, React, TypeScript, Tailwind CSS, TanStack Query, and Zod.
The app calls the sibling Spring API controllers. MSW is an optional demo mode.

## Run locally

Requires Node.js 22.12+ and npm (MSW 3 requires a newer Node version than Next.js).
Node.js 24 was used during setup and is recorded in `.nvmrc`.

```powershell
cd business-app
npm ci
npm run dev
```

On Windows, stop `npm run dev` with Ctrl+C before running `npm ci` or changing
dependencies. Next.js loads native CSS modules that Windows cannot replace while
the server is running. An `EPERM unlink` on `lightningcss*.node` usually means the
preview server (including one started by an agent) still holds that file open.

Start the Spring API on port 8080 with its database configured, then open
http://localhost:3000. Next.js proxies `/api/*` to `http://localhost:8080/api/*`.
The catalog fetches products, categories, variants, and images from their
controllers; checkout and the order workspace use `/api/shopOrders`.

For a different backend, copy `.env.example` to `.env.local`, set `API_ORIGIN`
to its origin (without `/api`), and restart Next.js. Keep
`NEXT_PUBLIC_API_BASE_URL=/api` to use the same-origin proxy without CORS setup.

For offline demos, set `NEXT_PUBLIC_API_MOCKING=enabled` in `.env.local` and
restart Next.js. Mocks only run in development. Fully reload any already-open
preview tabs when switching modes. Demo and real-API carts use separate storage
keys so sample variant IDs cannot become real purchases.

## Fieldwork frontend

The handmade jewellery storefront uses ivory, sand, olive, and clay tones, quiet
serif headings, a light hero, and a simple four-column collection. The shared
shell, product detail, bag, and checkout support light and dark themes.
ReUI and shadcn components use the installed `radix-nova` style and Lucide icons.

| Route                | Workflow                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------- |
| `/`                  | Active products, category navigation, ReUI filters, and price sorting                                |
| `/products/[slug]`   | Images, size/color options, stock, quantity, and add to bag                                          |
| `/cart`              | Persistent variant quantities, removal, availability checks, and subtotal                            |
| `/checkout`          | DTO-validated delivery form, cash-on-delivery submission, and server-confirmed receipt               |
| `/admin/orders`      | ReUI order grid, sorting, filters, pagination, and real order counts                                 |
| `/admin/orders/[id]` | Delivery snapshots, notes, editable items, valid status/payment actions, cancellation, and archiving |

UI components import `shopApi`, never mock fixtures. Only cart variant IDs and
quantities are stored locally; delivery information and receipts are not saved to
browser storage. New mock orders live for the current tab session and disappear
on full reload. Existing seed orders are restored on reload.

The mock database uses `src/mocks/jewellerySeed.ts` to adapt the generated API
fixtures into a jewellery demo without changing the source API or sync output.
Names, options, and order snapshots are consistent; prices and stock are samples.
AI-generated concept photos in `public/images/jewellery-*.png` illustrate the
demo collection and are labelled as samples. Real API image URLs take precedence.
Replace the sample catalog and imagery with actual products before launch.

The public storefront supports guest checkout. Clerk sign-in enables customer
accounts and access to the admin workspace for users with the database `ADMIN` role.

### ReUI references and previews

The ReUI MCP is not connected in this environment, so discovery and installation
used the documented shadcn CLI fallback. The official pages below include live
component previews. Installed examples were read and adapted as reference code.

- [Data Grid / dense layout example](https://reui.io/docs/components/radix/data-grid)
- [Filters / custom-editor example](https://reui.io/docs/components/radix/filters)
- [Frame](https://reui.io/docs/components/radix/frame)
- [Badge](https://reui.io/docs/components/radix/badge)
- [Alert](https://reui.io/docs/components/radix/alert)
- shadcn previews: [Button](https://ui.shadcn.com/docs/components/button),
  [Card](https://ui.shadcn.com/docs/components/card),
  [Input](https://ui.shadcn.com/docs/components/input),
  [Label](https://ui.shadcn.com/docs/components/label),
  [Textarea](https://ui.shadcn.com/docs/components/textarea),
  [Select](https://ui.shadcn.com/docs/components/select),
  [Sheet](https://ui.shadcn.com/docs/components/sheet),
  [Dialog](https://ui.shadcn.com/docs/components/dialog),
  [Alert Dialog](https://ui.shadcn.com/docs/components/alert-dialog),
  [Skeleton](https://ui.shadcn.com/docs/components/skeleton),
  [Empty](https://ui.shadcn.com/docs/components/empty),
  [Separator](https://ui.shadcn.com/docs/components/separator),
  [Sonner](https://ui.shadcn.com/docs/components/sonner), and
  [Tooltip](https://ui.shadcn.com/docs/components/tooltip).

Registry-owned code under `components/ui`, `components/reui`, and
`components/examples` remains unchanged and is excluded from application ESLint
and formatting. It is included in TypeScript and build checks. This avoids
rewriting ReUI internals to satisfy React Compiler lint rules when this app does
not enable React Compiler. Custom code under `components/shop` is fully linted.

## Develop against the contract

- `src/lib/api/types.ts`: all 18 Java DTOs and four enums as TypeScript types.
- `src/lib/api/schemas.ts`: generated Zod schemas for validation in forms and mocks.
- `src/lib/api/client.ts`: typed list/get/create/update/delete methods for all five resources.
- `src/mocks/seedData.ts`: generated fictional catalog and order fixtures.
- `src/mocks/handlers.ts`: HTTP mocks with validation, 404s, uniqueness, references, and version conflicts.
- `src/mocks/database.ts`: checkout snapshots, stock reconciliation, order transitions, cancellation, and archiving.
- `src/app/providers.tsx`: waits for MSW before rendering data consumers, then provides TanStack Query.

Components should import `shopApi` and DTO types; keep fixture imports in `src/mocks`.
Use TanStack Query to load data and invalidate affected queries after mutations.
Requests and responses have the same shape in mock and live modes. Lists are arrays
ordered by ID, matching the current API; no pagination envelope is invented.

```tsx
import { useQuery } from "@tanstack/react-query";
import { shopApi } from "@/lib/api/client";

const products = useQuery({
  queryKey: ["products"],
  queryFn: shopApi.products.list,
});
```

Copy the latest `version` into update requests and handle `ApiError.status === 409`
by asking the user to reload. Reuse the same checkout key for retries of one
checkout attempt; a duplicate receives 409, as in the API.

Mock mutations persist in memory within the current tab and reset on full reload.
They do not change the backend or local database. Initial fixtures include active,
draft, sold-out, and inactive variants and placed, confirmed, completed, paid,
and cancelled orders. Mock checkout uses MKD and zero shipping, matching backend
defaults; the backend remains responsible for authoritative prices and totals.

Browser mocks only intercept client-side requests. This initial workspace uses
client-side queries. Add server-side API fetching when implementing public pages
against the live API; browser MSW cannot intercept Server Component requests.

## Sync after API changes

From this directory, with the sibling `business-api` checkout available:

```powershell
npm run sync:api
npm run check:api
```

The generator reads Java records, enums, and Bean Validation annotations, plus
`business-api/src/main/resources/db/changelog/mock/populate_mock_data.xml`. It resolves
fixture foreign keys locally and nests order items into order responses.
Generated files are committed so the frontend can run independently.

The generator supports the types and annotation forms currently used in this API;
it is not a general Java/OpenAPI compiler. Response nullability is explicitly
listed in the generator because response records do not declare it. Review that
list when adding response fields. Long IDs use JavaScript safe integers, money is
represented as JSON numbers, and Instants remain ISO strings. Mocks approximate
business behavior and cannot reproduce database locking or cross-tab concurrency.
Use `node scripts/syncApi.mjs --contracts-only` to regenerate only the DTOs and
schemas. Add `--check` to verify them without regenerating mock fixtures.

## Connect the real API

Copy `.env.example` to `.env.local`, then configure:

```dotenv
NEXT_PUBLIC_API_MOCKING=disabled
NEXT_PUBLIC_API_BASE_URL=/api
API_ORIGIN=http://localhost:8080
```

Restart `npm run dev` after environment changes. The same-origin rewrite forwards
API requests to Spring. Requests that need an account carry a Clerk bearer token.

## Clerk setup

1. In Clerk, enable email sign-up and verification. Configure the publishable
   key and server-only `CLERK_SECRET_KEY` in `.env.local`.
2. Configure Spring with the same Clerk Frontend API issuer and secret key, and
   the exact frontend origin in `CLERK_AUTHORIZED_PARTIES`. Start with a database
   whose three user key columns use the string types in the shop schema.
3. Sign in as the intended staff user. The storefront creates the local profile
   when the Clerk session loads. A database operator can grant `ADMIN` to that exact
   Clerk user ID.
   Keep this grant out of the public sign-up flow.

Test Clerk against the live Spring API with MSW disabled. Without Clerk keys the
storefront can still serve guests. Signed-in purchases appear in `/account`,
which also offers saved billing addresses.

Production builds never start MSW. Set the live API URL at build time; `NEXT_PUBLIC_`
variables are public and must never hold secrets. When removing mocks, delete
`src/mocks`, the mock-startup branch in `providers.tsx`, and
`public/mockServiceWorker.js`; remove MSW, its package configuration, and mock tests.
Keep the typed client and generated DTOs/schemas. Decouple fixture generation from
`sync:api` if retaining contract generation after removing fixtures.

## Languages

The flag menu in the header switches between Македонски and English. The choice
is saved in local storage; a first visit uses the browser language when supported.
UI copy, validation, filters, table controls, and prices follow the selected language.
Translations live in `src/lib/i18n/messages.ts`. Known demo product content is
translated there too; new API content keeps its original text until a translation
is supplied. Customer input and API identifiers are never translated.

## Administration

Sign in as an administrator and open `/admin`. The left-side navigation provides Orders, Products, and
Categories; the storefront has no admin links. Product and category records can
be created, edited, searched, and deleted with confirmation. Each product's
**Options & images** page manages SKUs, prices, stock, sizes, colors, and image
URLs. New products default to drafts; add an active option with stock and a price
before making a product active. Updates use the API's version field to detect
conflicting edits and refresh catalog data after saving.

## Verification

```powershell
npm run check:api
npm run typecheck
npm run lint
npm test
npm run format:check
npm run build
```

The tests exercise the same HTTP handlers and client used by the browser, including
DTO fixture shapes, CRUD, conflicts, checkout, rollback on invalid stock, snapshot
prices, cancellation, and paid-order restrictions.

The clean install reports 21 advisories (19 moderate, 2 low) in ESLint and the
shadcn registry CLI's dependency trees; no high or critical findings were reported.
These are development dependencies. Avoid `npm audit fix --force`, which proposes
incompatible downgrades. Revisit compatible tooling updates when available.

## Official setup references

- [Next.js installation](https://nextjs.org/docs/app/getting-started/installation)
- [create-next-app CLI](https://nextjs.org/docs/app/api-reference/cli/create-next-app)
- [Tailwind with Next.js](https://tailwindcss.com/docs/installation/framework-guides/nextjs)
- [MSW browser integration](https://mswjs.io/guides/integrations/browser)
- [MSW setupServer](https://mswjs.io/api/setup-server)
- [TanStack Query](https://tanstack.com/query/latest/docs/framework/react/overview)
