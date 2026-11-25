require("dotenv").config();

const mongoose = require("mongoose");
const Watch = require("../models/Watch");

const APPLY_CHANGES = process.argv.includes("--apply");

const BRAND_NAMES = {
  omega: "Omega",
  rolex: "Rolex",
  tudor: "Tudor",
  cartier: "Cartier",
  seiko: "Seiko",
};

function normalizeBrand(brand) {
  const cleaned = brand.trim();

  return BRAND_NAMES[cleaned.toLowerCase()] || cleaned;
}

function hasValue(value) {
  if (Array.isArray(value)) {
    return value.length > 0;
  }

  if (typeof value === "string") {
    return value.trim().length > 0;
  }

  return value !== null && value !== undefined;
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  console.log("Connected to MongoDB");
  console.log(
    APPLY_CHANGES ? "APPLY MODE" : "PREVIEW MODE"
  );

  try {
    const watches = await Watch.find().lean();
    const groups = new Map();

    // Group watches by normalized brand and reference
    for (const watch of watches) {
      const brand = normalizeBrand(watch.brand);
      const reference = watch.reference.trim().toUpperCase();

      const key = JSON.stringify([brand, reference]);

      if (!groups.has(key)) {
        groups.set(key, []);
      }

      groups.get(key).push(watch);
    }

    let duplicates = 0;
    let normalized = 0;

    const fields = [
      "model",
      "priceMedian",
      "priceLow",
      "priceHigh",
      "movements",
      "caseMaterials",
      "sizes",
      "yearMin",
      "yearMax",
      "imageUrl",
      "sourceUrl",
    ];

    for (const group of groups.values()) {
      // Prefer the most recently updated record
      group.sort(
        (a, b) =>
          new Date(b.updatedAt || 0) -
          new Date(a.updatedAt || 0)
      );

      const primary = group[0];

      const merged = {
        brand: normalizeBrand(primary.brand),
        reference: primary.reference.trim().toUpperCase(),
      };

      // Preserve populated fields from duplicate records
      for (const field of fields) {
        const source = group.find(
          (watch) => hasValue(watch[field])
        );

        if (source) {
          merged[field] = source[field];
        }
      }

      const redundant = group.slice(1);

      duplicates += redundant.length;

      if (
        primary.brand !== merged.brand ||
        primary.reference !== merged.reference
      ) {
        normalized++;
      }

      if (redundant.length > 0) {
        console.log(
          `Merge: ${merged.brand} ${merged.reference}`
        );
      }

      if (APPLY_CHANGES) {
        const session = await mongoose.startSession();

        try {
          await session.withTransaction(async () => {
            if (redundant.length > 0) {
              await Watch.deleteMany(
                {
                  _id: {
                    $in: redundant.map(watch => watch._id),
                  },
                },
                { session }
              );
            }

            await Watch.updateOne(
              { _id: primary._id },
              { $set: merged },
              { session, runValidators: true }
            );
          });
        } finally {
          await session.endSession();
        }
      }
    }

    console.log("\nNormalization Summary:");

    console.table({
      originalRecords: watches.length,
      duplicateRecords: duplicates,
      recordsToNormalize: normalized,
      expectedTotal: groups.size,
    });

    if (!APPLY_CHANGES) {
      console.log("\nPreview complete. No data modified.");
    }
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Normalization failed:", error);
  process.exitCode = 1;
});