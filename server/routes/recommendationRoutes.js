const express = require("express");
const Watch = require("../models/Watch");

const {
  rankWatches,
} = require("../services/recommendationService");

const router = express.Router();

router.post("/", async (req, res) => {
  try {
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        message: "Invalid request body",
      });
    }

    const {
      maxPrice,
      brand = "",
      movement = "",
      caseMaterial = "",
      braceletMaterial = "",
      limit = 10,
    } = req.body;

    // Validate maximum budget
    if (
      maxPrice !== undefined &&
      (!Number.isFinite(maxPrice) || maxPrice < 0)
    ) {
      return res.status(400).json({
        message: "Invalid maximum budget",
      });
    }

    // Validate text preferences
    const textPreferences = [
      brand,
      movement,
      caseMaterial,
      braceletMaterial,
    ];

    if (
      !textPreferences.every(
        (value) =>
          typeof value === "string" &&
          value.length <= 100
      )
    ) {
      return res.status(400).json({
        message: "Invalid preference parameters",
      });
    }

    // Validate recommendation limit
    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 50
    ) {
      return res.status(400).json({
        message: "Limit must be between 1 and 50",
      });
    }

    // Require at least one preference
    const hasPreferences =
      maxPrice !== undefined ||
      textPreferences.some(
        (value) => value.trim().length > 0
      );

    if (!hasPreferences) {
      return res.status(400).json({
        message: "Provide at least one preference",
      });
    }

    const preferences = {
      maxPrice,
      brand: brand.trim(),
      movement: movement.trim(),
      caseMaterial: caseMaterial.trim(),
      braceletMaterial: braceletMaterial.trim(),
    };

    // Apply strict budget filtering in MongoDB
    const filter = {
      priceMedian: { $gte: 0 },
    };

    if (maxPrice !== undefined) {
      filter.priceMedian.$lte = maxPrice;
    }

    // Retrieve eligible watches
    const watches = await Watch.find(filter).lean();

    // Score and rank watches
    const ranked = rankWatches(
      watches,
      preferences
    );

    // Return the highest-ranked recommendations
    const recommendations = ranked.slice(0, limit);

    res.json({
      preferences,
      totalEligible: ranked.length,
      totalReturned: recommendations.length,
      recommendations,
    });
  } catch (error) {
    console.error(
      "Failed to generate recommendations:",
      error
    );

    res.status(500).json({
      message: "Failed to generate recommendations",
    });
  }
});

module.exports = router;