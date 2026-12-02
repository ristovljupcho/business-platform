# Shop API scaffold

All routes support POST (create), GET (full list), GET /{id}, PUT /{id},
and DELETE /{id}. List endpoints return JSON arrays ordered by ID, without pagination parameters.
Updates require the current `version` from a GET response.

| Route | Resource |
| --- | --- |
| `/api/products` | Products, including optional `categoryId` |
| `/api/categories` | Categories |
| `/api/productVariants` | Sellable size/color combinations |
| `/api/productImages` | Product images, optionally specific to a variant |
| `/api/shopOrders` | Orders with nested order items |

## Neon connection

The `neon` profile is enabled by default and reads `NEON_DATABASE_URL`,
`NEON_DATABASE_USERNAME`, and `NEON_DATABASE_PASSWORD` from `.env` in the API's
working directory. Use the shop's own Neon credentials; see `.env.example`.

The application binds its Hikari datasource explicitly from Neon settings, so
unrelated Windows `SPRING_DATASOURCE_URL`, username, or password settings cannot
redirect it. Liquibase uses that same datasource and `neon.liquibase` settings,
so global `SPRING_LIQUIBASE_*` variables cannot redirect migrations either.
The connection pool defaults to at most five connections and no idle connections.

## Catalog

Create a category, then create or update a product with its `categoryId`.
Publish a product with `status: "ACTIVE"` before accepting purchases.

POST `/api/productVariants`:

```json
{
  "productId": 1,
  "sku": "NIKE-SHIRT-XL-BLUE",
  "size": "XL",
  "color": "Blue",
  "price": 1200.00,
  "stockQuantity": 8,
  "active": true
}
```

Use empty strings for size/color on a default variant with no options. SKU is
unique across the shop; size/color combinations are unique within a product.
`stockQuantity` means units still available for purchase, excluding placed orders.
Variant and image PUT requests omit `productId`; their parent product is immutable.

POST `/api/productImages`:

```json
{
  "productId": 1,
  "variantId": 1,
  "url": "https://example.com/shirt-blue.jpg",
  "altText": "Blue Nike shirt",
  "sortOrder": 0
}
```

Omit `variantId` for a shared image. A variant-specific image must reference a
variant belonging to the same product. Foreign keys prevent deleting referenced
catalog records; deactivate variants or archive products instead.

## Cash on delivery orders

Configure `SHOP_CURRENCY` and `SHOP_SHIPPING_FEE` in `.env` (defaults: MKD and 0.00).
All prices use that currency; changing it does not convert existing catalog prices.
Prices are final unit prices; tax calculations and discounts are outside this scaffold.

POST `/api/shopOrders`:

```json
{
  "checkoutKey": "a-unique-key-for-this-checkout",
  "recipientName": "Customer Name",
  "phone": "+38970000000",
  "email": "customer@example.com",
  "addressLine1": "Street 1",
  "addressLine2": null,
  "city": "Skopje",
  "postalCode": "1000",
  "country": "MK",
  "notes": "Call before delivery",
  "items": [{"variantId": 1, "quantity": 2}]
}
```

Checkout keys are unique; reusing one returns 409 and cannot create a second order.
New checkout requests require a valid, non-blank email. Orders expose a nullable
`userId`. Guest orders return `null`. Account orders return the Clerk user ID
stored in `shop.users.id`.
The checkout request does not accept a user ID. All current checkouts remain guest
orders until authentication is implemented; authenticated ownership must then be
assigned by the server. The order email is a snapshot, independent of user profiles.
Existing orders may retain their original missing email and remain readable.

Duplicate variants in a request are rejected; increase their quantity instead.
Prices, product names, SKU, options, currency, shipping fee, and the delivery address
are saved as snapshots. The server calculates totals and deducts stock transactionally.
Variant row locks prevent simultaneous checkouts from overselling.

PUT `/api/shopOrders/1`:

```json
{
  "status": "CONFIRMED",
  "paymentStatus": "UNPAID",
  "notes": "Confirmed by phone",
  "version": 0
}
```

Status progresses `PLACED` → `CONFIRMED` → `COMPLETED`. Placed or confirmed unpaid
orders can become `CANCELLED`. Payment is always `CASH_ON_DELIVERY`; mark it `PAID`
manually after confirming collection/remittance, only on a completed order.
Completing an order leaves it unpaid unless explicitly marked paid. Payment reversal,
returns, and refunds are outside this scaffold.

Order items are managed through their order, not through independent endpoints.
While an order remains `PLACED` and `UNPAID`, PUT may include `items` with the full
desired list. Omitted items are removed, new variants are added, and changed quantities
reconcile stock. Existing items retain their original prices. Omit `items` to leave them
unchanged. Customer/delivery snapshots are immutable after creation.

Cancellation restores stock exactly once. DELETE cancels and archives an eligible
unpaid order; completed or paid orders cannot be deleted. Archived orders disappear
from API reads, while their history remains in the database.

No courier integration or tracking is included. Authentication and authorization
are not implemented; these management routes are not ready for public exposure.

## Migrations and verification

The schema and table definitions are consolidated in
`db/changelog/changes/database_schema.xml`. The master creates the schema, then
tables in foreign-key dependency order; mock data remains in its separate changelog.
All entities inherit audit fields and optimistic locking from `AbstractEntity`.

Table-creation changesets use `runAlways`, `runOnChange`, and a table-existence
precondition. On startup, missing tables are created and existing tables are skipped.
Liquibase renames existing `shop.shop_order` or `shop."order"` tables to `shop.orders`
in place, preserving rows and foreign keys. Fresh databases create `shop.orders` directly.
The order-user changeset adds the nullable foreign key and index when needed.

Drop dependent tables together when foreign keys require it. Dropping a referenced
table with CASCADE can remove constraints from surviving tables; their creation
changesets will not repair those constraints unless those tables are also recreated.

The changelogs were validated with Liquibase offline, and PostgreSQL SQL was generated
for review. Unit/controller tests cover catalog boundaries, order validation, snapshots,
stock arithmetic, cancellations, edits, and payment/status rules. Application compilation,
test execution, and live database migrations require a separate run per AGENTS.md.

## Users

`shop.users.id` stores the Clerk user ID as a string. Both `shop.orders.user_id`
and `shop.billing_address.user_id` reference it. These definitions apply when the
tables and columns are created. Databases with numeric user IDs require a separate
conversion before using Clerk IDs.

User records store a name, email, role, timestamps, and optimistic-lock version.
Email addresses are unique ignoring case and surrounding spaces. Roles are
`ADMIN` (page administrator) and `USER` (regular user). New records default to
`USER` in both Java and PostgreSQL.

The user entity and repository provide persistence only. Authentication, password
storage, user endpoints, and role-based access enforcement are not implemented.
No administrator account is seeded. Liquibase creates the table on API startup.

## Mock data

Add `LIQUIBASE_CONTEXTS=mock` to `.env`, then start the API against a development
database. `db/changelog/mock/populate_mock_data.xml` is the only mock data file. Remove the
setting afterward if desired; restarting does not insert duplicate mock datasets.

The handmade jewelry seed includes glass bead bracelets, wire-wrapped pendant necklaces,
freshwater pearl earrings, polymer clay studs, and macrame friendship bracelets.
The seed uses the configured `SHOP_CURRENCY` and contains 3 categories, 5 products,
9 variants, 6 placeholder images, 2 users, 3 billing addresses, 5 fictional orders,
and 6 order items. One mock user has two saved billing addresses. Two orders link
to mock users, including existing copies of those mock orders with no user assigned.
The other three orders are guest orders. The seed includes
draft and sold-out products and placed, confirmed, completed, paid, and cancelled
orders. Stock already accounts for every non-cancelled order; cancelled orders have
their stock restored. Historical sample orders have zero shipping fees.

Mock slugs, SKUs, order numbers, checkout keys, and user emails have a `mock`/`MOCK` prefix.
IDs come from the normal identity sequences and relationships resolve through unique
slugs, SKUs, order numbers, and user emails. Each table's mock inserts run only
when that table has no mock records. An empty recreated table can
therefore receive its mock dataset again. Partially present mock datasets are left
unchanged; this is not a row-by-row synchronization mechanism.

The mock changesets use `context="@mock"`, so omitting a context skips all mock data.

## Naming conventions

Java types use PascalCase; fields, methods, packages, and API JSON properties use
camelCase. Database objects and Liquibase filenames use snake_case; Markdown
filenames use uppercase.

Creation changesets directly define the current snake_case database structure.
