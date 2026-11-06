import assert from "node:assert/strict";
import { test } from "node:test";
import { macedonian, translate, languages } from "../src/lib/i18n/messages";
import {
  macedonianFilterLabels,
  macedonianGridI18n,
} from "../src/lib/i18n/reui";
import { validationMessage, localizedError } from "../src/lib/i18n/errors";
import { CreateShopOrderRequestSchema } from "../src/lib/api/schemas";
import { ApiError } from "../src/lib/api/client";
import { formatMoney } from "../src/lib/i18n/format";

test("amounts follow the selected language without changing currency or value", () => {
  assert.equal(formatMoney("mk", 1200.5, "MKD"), "1.200,50\u00a0ден.");
  assert.match(formatMoney("en", 1200.5, "MKD"), /1,200\.50/);
  assert.match(formatMoney("mk", 1200.5, "EUR"), /1\.200,50/);
});

test("both languages interpolate values without translating user input or API identifiers", () => {
  assert.equal(
    translate("mk", "Shopping bag, {count} items", { count: 3 }),
    "Кошничка, 3 производи",
  );
  assert.equal(
    translate("en", "Shopping bag, {count} items", { count: 3 }),
    "Shopping bag, 3 items",
  );
  assert.equal(translate("mk", "MOCK-BEAD-16-GREEN"), "MOCK-BEAD-16-GREEN");
  assert.equal(translate("mk", "constructor"), "constructor");
  assert.equal(translate("mk", "Product {toString}"), "Product {toString}");
  assert.equal(
    translate("mk", "Untranslated customer-provided content"),
    "Untranslated customer-provided content",
  );
  assert.deepEqual(
    languages.map(({ code }) => code),
    ["mk", "en"],
  );
});

test("translations retain every interpolation placeholder", () => {
  for (const [english, macedonianText] of Object.entries(macedonian)) {
    assert.ok(macedonianText.trim(), english);
    const placeholders = (value: string) =>
      [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    assert.deepEqual(
      placeholders(macedonianText),
      placeholders(english),
      english,
    );
  }
});

test("changing language keeps validation errors useful and translatable after validation", () => {
  const parsed = CreateShopOrderRequestSchema.safeParse({});
  assert.equal(parsed.success, false);
  if (parsed.success) return;
  const issue = parsed.error.issues.find(
    (issue) => issue.path[0] === "recipientName",
  )!;
  assert.equal(validationMessage(issue, "mk"), "Ова поле е задолжително.");
  assert.equal(validationMessage(issue, "en"), "This field is required.");
  const conflict = new ApiError(409, "Stock changed for variant 1.");
  assert.equal(localizedError(conflict, "en"), conflict.message);
  assert.match(localizedError(conflict, "mk"), /достапноста/);
});

test("ReUI table and filter controls have Macedonian labels and dynamic announcements", () => {
  assert.equal(macedonianFilterLabels.addFilter, "Додај филтер");
  assert.equal(macedonianFilterLabels.resultsAnnouncement(2), "2 резултати");
  assert.equal(macedonianGridI18n.labels!.rowsPerPage, "Редови по страница");
  assert.equal(
    macedonianGridI18n.labels!.paginationInfo!({ from: 1, to: 5, count: 12 }),
    "1 – 5 од 12",
  );
});
