
require("dotenv").config();

const mongoose = require("mongoose");
const Watch = require("../models/Watch");

const BASE_URL = "https://spacecitytimepiece.com/api/v1/watches";

const BRAND_NAMES = {
  omega: "Omega",
  rolex: "Rolex",
  tudor: "Tudor",
  cartier: "Cartier",
  seiko: "Seiko",
};

const LIMIT_PER_BRAND = 100;
const REFS_PER_MODEL_PER_PASS = 2;

async function importBrand(brand) {
  const response = await fetch(`${BASE_URL}/${brand}.json`);

  if (!response.ok) {
    throw new Error(`Failed to fetch ${brand}: ${response.status}`);
  }

  const data = await response.json();
  const watches = [];
  const seen = new Set();

  // Group valid references by model
  const modelGroups = (data.models || []).map((model) => {
    const validRefs = (model.refs || []).filter((ref) => {
      const price = Number(ref.price?.median);
      const reference = String(
        ref.ref || ref.reference || ""
      ).trim();

      return (
        Number.isFinite(price) &&
        price > 0 &&
        reference.length > 0
      );
    });

    return {
      model,
      refs: validRefs,
    };
  });

  // Import references across different models
  let offset = 0;

  const maxRefs = Math.max(0, ...modelGroups.map(({ refs }) => refs.length));

  while (watches.length < LIMIT_PER_BRAND && offset < maxRefs) {
    let addedThisPass = 0;

    for (const { model, refs } of modelGroups) {
      const end = Math.min(
        offset + REFS_PER_MODEL_PER_PASS,
        refs.length
      );

      for (let i = offset; i < end; i++) {
        const ref = refs[i];

        const reference = String(ref.ref || ref.reference || "").trim().toUpperCase();

        if (seen.has(reference)) {
          continue;
        }

        seen.add(reference);
        
        watches.push({
          brand: BRAND_NAMES[brand],
          model: model.name,
          reference,
          name: ref.name,

          // Historical pricing
          priceMedian: Number(ref.price.median),
          priceLow: ref.price?.low,
          priceHigh: ref.price?.high,
          priceP25: ref.price?.p25,
          priceP75: ref.price?.p75,
          sampleCount: ref.sample_count,

          // Watch specifications
          movements: ref.movements || [],
          caseMaterials: ref.case_materials || [],
          braceletMaterials: ref.bracelet_materials || [],

          sizes: (ref.sizes || [])
            .map(size => parseFloat(size))
            .filter(size => Number.isFinite(size) && size > 0),

          // Additional attributes
          conditions: ref.conditions || [],
          sex: ref.sex || [],

          // Production years
          yearMin: ref.year_range?.[0],
          yearMax: ref.year_range?.[1],

          // External resources
          imageUrl: ref.image_url,
          sourceUrl: `${BASE_URL}/${brand}.json`,
        });


        if (watches.length >= LIMIT_PER_BRAND) {
          break;
        }
      }

      if (watches.length >= LIMIT_PER_BRAND) {
        break;
      }
    }

    offset += REFS_PER_MODEL_PER_PASS;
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
      update: {
        $set: watch,
      },
      upsert: true,
    },
  }));

  await Watch.bulkWrite(operations);

  const uniqueModels = new Set(
    watches.map((watch) => watch.model)
  );

  console.log(
    `${brand}: Imported ${watches.length} watches across ${uniqueModels.size} models`
  );
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  console.log("Connected to MongoDB");

  try {
    for (const brand of BRANDS) {
      try {
        await importBrand(brand);
      } catch (error) {
        console.error(
          `${brand}: ${error.message}`
        );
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