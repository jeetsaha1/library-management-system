import "../config/env.js";
import mongoose from "mongoose";
import Book from "../models/Book.js";
import { connectDB } from "../config/db.js";
import { CATALOGUE_SEED } from "../data/catalogueSeed.js";

async function prepareOptionalIsbnIndex() {
  const duplicateIsbns = await Book.aggregate([
    { $match: { isbn: { $type: "string", $ne: "" } } },
    { $group: { _id: "$isbn", count: { $sum: 1 } } },
    { $match: { count: { $gt: 1 } } },
    { $limit: 1 },
  ]);

  if (duplicateIsbns.length > 0) {
    throw new Error(
      `Cannot enforce ISBN uniqueness: duplicate ISBN "${duplicateIsbns[0]._id}" exists.`
    );
  }

  const indexName = "isbn_nonempty_unique";
  const indexes = await Book.collection.indexes();
  const targetExists = indexes.some((index) => index.name === indexName);
  const obsoleteUniqueIndexes = indexes.filter(
    (index) =>
      index.name !== indexName &&
      index.unique &&
      index.key?.isbn === 1 &&
      Object.keys(index.key).length === 1
  );

  for (const index of obsoleteUniqueIndexes) {
    await Book.collection.dropIndex(index.name);
  }

  await Book.updateMany(
    { isbn: "" },
    { $unset: { isbn: 1 } }
  );

  if (!targetExists) {
    await Book.collection.createIndex(
      { isbn: 1 },
      {
        name: indexName,
        unique: true,
        partialFilterExpression: {
          isbn: { $type: "string", $gt: "" },
        },
      }
    );
  }
}

async function seedCatalogue() {
  await connectDB();

  await prepareOptionalIsbnIndex();
  await Book.updateMany(
    { category: { $exists: false } },
    { $set: { category: "General" } }
  );

  const operations = CATALOGUE_SEED.map((book) => ({
    updateOne: {
      filter: { category: book.category, title: book.title },
      update: { $setOnInsert: book },
      upsert: true,
    },
  }));
  const result = await Book.bulkWrite(operations, { ordered: false });

  console.log(
    `Catalogue seed complete: ${result.upsertedCount} new titles added from ${CATALOGUE_SEED.length} seed records.`
  );
}

try {
  await seedCatalogue();
} catch (error) {
  console.error("Catalogue initialization failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect().catch(() => {});
}
