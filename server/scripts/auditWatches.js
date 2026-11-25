require("dotenv").config();

const mongoose = require("mongoose");
const Watch = require("../models/Watch");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  console.log("Connected to MongoDB");

  try {
    const watches = await Watch.find().lean();

    console.log(`\nTotal watches: ${watches.length}`);

    // Check brand capitalization
    const brands = await Watch.distinct("brand");

    console.log("\nStored brand names:");
    console.log(brands);

    // Check missing or invalid information
    const audit = {
      missingMovement: 0,
      missingMaterial: 0,
      missingSize: 0,
      missingImage: 0,
      invalidPrice: 0,
      missingModel: 0,
      missingReference: 0,
    };

    const seen = new Set();
    const duplicates = [];

    for (const watch of watches) {
      if (!watch.movements?.some(v => v?.trim())) {
        audit.missingMovement++;
      }

      if (!watch.caseMaterials?.some(v => v?.trim())) {
        audit.missingMaterial++;
      }

      if (!watch.sizes?.some(v => Number.isFinite(v) && v > 0)) {
        audit.missingSize++;
      }

      if (!watch.imageUrl?.trim()) {
        audit.missingImage++;
      }

      if (
        !Number.isFinite(watch.priceMedian) ||
        watch.priceMedian <= 0
      ) {
        audit.invalidPrice++;
      }

      if (!watch.model?.trim()) {
        audit.missingModel++;
      }

      if (!watch.reference?.trim()) {
        audit.missingReference++;
      }

      // Detect case-insensitive duplicate references
      if (watch.brand?.trim() && watch.reference?.trim()) {
        const key = JSON.stringify([
          watch.brand.trim().toLowerCase(),
          watch.reference.trim().toUpperCase(),
        ]);

        if (seen.has(key)) {
          duplicates.push({
            brand: watch.brand,
            model: watch.model,
            reference: watch.reference,
          });
        } else {
          seen.add(key);
        }
      }
    }

    console.log("\nData Quality Report:");

    console.table(
      Object.entries(audit).map(([issue, count]) => ({
        Issue: issue,
        Count: count,
        Percentage: watches.length
          ? `${((count / watches.length) * 100).toFixed(2)}%`
          : "0%",
      }))
    );

    console.log(`\nPotential duplicates: ${duplicates.length}`);

    if (duplicates.length > 0) {
      console.table(duplicates);
    }

  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Audit failed:", error);
  process.exitCode = 1;
});