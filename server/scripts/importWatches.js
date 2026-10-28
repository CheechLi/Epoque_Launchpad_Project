
require("dotenv").config();

const mongoose = require("mongoose");
const Watch = require("../models/Watch");

const BASE_URL = "https://spacecitytimepiece.com/api/v1/watches";

const BRANDS = [
  "omega",
  "rolex",
  "tudor",
  "cartier",
  "seiko",
];

const LIMIT_PER_BRAND = 100;

async function importBrand(brand) {
  const response = await fetch(`${BASE_URL}/${brand}.json`);

  if (!response.ok) {
    throw new Error(`Failed to fetch ${brand}: ${response.status}`);
  }

  const data = await response.json();
  const watches = [];

  for (const model of data.models || []) {
    for (const ref of model.refs || []) {
      const priceMedian = Number(ref.price?.median);

      if (!Number.isFinite(priceMedian) || priceMedian <= 0) {
        continue;
      }

      const reference = String(ref.ref || ref.reference || "").trim();
      if (!reference) continue;

      watches.push({
        brand: data.brand || brand,
        model: model.name,
        reference,
        priceMedian,
        priceLow: ref.price?.low,
        priceHigh: ref.price?.high,
        movements: ref.movements || [],
        caseMaterials: ref.case_materials || [],
        sizes: (ref.sizes || [])
          .map(Number)
          .filter(Number.isFinite),
        yearMin: ref.year_range?.[0],
        yearMax: ref.year_range?.[1],
        imageUrl: ref.image_url,
        sourceUrl: `${BASE_URL}/${brand}.json`,
      });

      if (watches.length >= LIMIT_PER_BRAND) break;
    }

    if (watches.length >= LIMIT_PER_BRAND) break;
  }

  if (watches.length === 0) {
    console.log(`${brand}: No valid watches found`);
    return;
  }

  const operations = watches.map((watch) => ({
    updateOne: {
      filter: {
        brand: watch.brand,
        reference: watch.reference,
      },
      update: { $set: watch },
      upsert: true,
    },
  }));

  await Watch.bulkWrite(operations);

  console.log(`${brand}: Imported ${watches.length} watches`);
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("Connected to MongoDB");

  try {
    for (const brand of BRANDS) {
      try {
        await importBrand(brand);
      } catch (error) {
        console.error(`${brand}: ${error.message}`);
      }
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Import failed:", error);
  process.exitCode = 1;
});