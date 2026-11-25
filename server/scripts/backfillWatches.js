require("dotenv").config();
const mongoose = require("mongoose");
const Watch = require("../models/Watch");

const BASE_URL =
  "https://spacecitytimepiece.com/api/v1/watches";

const BRANDS = [
  "Omega",
  "Rolex",
  "Tudor",
  "Cartier",
  "Seiko",
];

const APPLY_CHANGES = process.argv.includes("--apply");

function hasValue(value) {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  return value !== undefined && value !== null;
}

async function backfillBrand(brand) {
  const url = `${BASE_URL}/${brand.toLowerCase()}.json`;

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(
      `Failed to fetch ${brand}: ${response.status}`
    );
  }

  const data = await response.json();

  // Index all API references for efficient lookup
  const referenceMap = new Map();

  for (const model of data.models || []) {
    for (const ref of model.refs || []) {
      const reference = String(ref.ref || ref.reference || "")
        .trim()
        .toUpperCase();

      if (reference) {
        referenceMap.set(reference, ref);
      }
    }
  }

  // Retrieve existing database records
  const watches = await Watch.find({ brand }).lean();

  const operations = [];
  let matched = 0;
  let unmatched = 0;

  for (const watch of watches) {
    const reference = watch.reference.trim().toUpperCase();
    const ref = referenceMap.get(reference);

    if (!ref) {
      unmatched++;
      continue;
    }

    matched++;

    const attributes = {
      name: ref.name,
      sampleCount: ref.sample_count,

      priceP25: ref.price?.p25,
      priceP75: ref.price?.p75,

      movements: ref.movements || [],
      caseMaterials: ref.case_materials || [],
      braceletMaterials: ref.bracelet_materials || [],

      sizes: (ref.sizes || [])
        .map(size => parseFloat(size))
        .filter(size => Number.isFinite(size) && size > 0),

      conditions: ref.conditions || [],
      sex: ref.sex || [],

      yearMin: ref.year_range?.[0],
      yearMax: ref.year_range?.[1],

      imageUrl: ref.image_url,
      sourceUrl: url,
    };

    // Do not overwrite existing data with empty values
    const updates = {};

    for (const [key, value] of Object.entries(attributes)) {
      if (hasValue(value)) {
        updates[key] = value;
      }
    }

    if (Object.keys(updates).length > 0) {
      operations.push({
        updateOne: {
          filter: { _id: watch._id },
          update: { $set: updates },
          upsert: false,
        },
      });
    }
  }

  if (APPLY_CHANGES && operations.length > 0) {
    const result = await Watch.bulkWrite(operations);

    console.log(`${brand}: Modified ${result.modifiedCount} records`);
  }

  return {
    brand,
    existingRecords: watches.length,
    matched,
    unmatched,
    scheduledUpdates: operations.length,
  };
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  console.log("Connected to MongoDB");
  console.log(APPLY_CHANGES ? "APPLY MODE" : "PREVIEW MODE");

  const results = [];

  try {
    for (const brand of BRANDS) {
      try {
        results.push(await backfillBrand(brand));
      } catch (error) {
        console.error(`${brand}: ${error.message}`);
        process.exitCode = 1;
      }
    }

    console.log("\nBackfill Summary:");
    console.table(results);

    console.log(
      "\nTotal watches:",
      await Watch.countDocuments()
    );

    if (!APPLY_CHANGES) {
      console.log("\nPreview complete. No data modified.");
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch(error => {
  console.error("Backfill failed:", error);
  process.exitCode = 1;
});