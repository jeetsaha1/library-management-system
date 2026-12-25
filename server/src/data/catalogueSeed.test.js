import assert from "node:assert/strict";
import {
  CATALOGUE_CATEGORIES,
  CATALOGUE_SEED,
} from "./catalogueSeed.js";

assert.ok(CATALOGUE_SEED.length >= 200, "Seed should contain at least 200 books.");
assert.ok(
  CATALOGUE_CATEGORIES.length >= 12,
  "Seed should contain at least 12 subject areas."
);
assert.equal(
  new Set(CATALOGUE_CATEGORIES).size,
  CATALOGUE_CATEGORIES.length,
  "Subject areas should be unique."
);

for (const category of CATALOGUE_CATEGORIES) {
  const books = CATALOGUE_SEED.filter((book) => book.category === category);
  assert.ok(books.length > 0, `${category} should contain books.`);
}

const uniqueTitles = new Set(
  CATALOGUE_SEED.map((book) => `${book.category}:${book.title}`)
);
assert.equal(uniqueTitles.size, CATALOGUE_SEED.length, "Seed titles should be unique per category.");
assert.ok(
  CATALOGUE_SEED.every(
    (book) => book.title && book.author && book.totalCopies > 0
  ),
  "Every seed record should contain usable catalogue details."
);

console.log(
  `Catalogue seed data verified: ${CATALOGUE_SEED.length} books across ${CATALOGUE_CATEGORIES.length} subject areas.`
);
