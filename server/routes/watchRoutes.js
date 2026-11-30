const express = require("express");
const mongoose = require("mongoose");
const Watch = require("../models/Watch");

const router = express.Router();

// Escape special regex characters in user input
const escapeRegex = (value) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// GET /api/watches
// Search, filter, and paginate watches
router.get("/", async (req, res) => {
  try {
    const {
      search = "",
      brand = "",
      model = "",
      movement = "",
      caseMaterial = "",
      braceletMaterial = "",
      maxPrice,
      sort = "default",
      page = "1",
      limit = "20",
    } = req.query;

    if (
      ![
        search,
        brand,
        model,
        movement,
        caseMaterial,
        braceletMaterial,
      ].every((value) => typeof value === "string")
    ) {
      return res.status(400).json({
        message: "Invalid search or filter parameters",
      });
    }

    const allowedSorts = [
      "default",
      "price_asc",
      "price_desc",
    ];

    if (!allowedSorts.includes(sort)) {
      return res.status(400).json({
        message: "Invalid sorting parameter",
      });
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(limitNumber) ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters",
      });
    }

    const filter = {};

    // Search by brand, model, or reference
    if (search.trim()) {
      const regex = new RegExp(
        escapeRegex(search.trim()),
        "i"
      );

      filter.$or = [
        { brand: regex },
        { model: regex },
        { reference: regex },
      ];
    }

    // Filter by brand
    if (brand.trim()) {
      filter.brand = new RegExp(
        `^${escapeRegex(brand.trim())}$`,
        "i"
      );
    }

    // Filter by model
    if (model.trim()) {
      filter.model = new RegExp(
        `^${escapeRegex(model.trim())}$`,
        "i"
      );
    }

    // Filter by movement type
    if (movement.trim()) {
      filter.movements = new RegExp(
        `^${escapeRegex(movement.trim())}$`,
        "i"
      );
    }

    // Filter by case material
    if (caseMaterial.trim()) {
      filter.caseMaterials = new RegExp(
        `^${escapeRegex(caseMaterial.trim())}$`,
        "i"
      );
    }

    // Filter by bracelet material
    if (braceletMaterial.trim()) {
      filter.braceletMaterials = new RegExp(
        `^${escapeRegex(braceletMaterial.trim())}$`,
        "i"
      );
    }

    // Filter by maximum price
    if (maxPrice !== undefined && maxPrice !== "") {
      const price = Number(maxPrice);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          message: "Invalid maximum price",
        });
      }

      filter.priceMedian = { $lte: price };
    }

    const sortOptions = {
      default: { createdAt: -1, _id: 1 },
      price_asc: { priceMedian: 1, _id: 1 },
      price_desc: { priceMedian: -1, _id: 1 },
    };

    const sortOrder = sortOptions[sort];

    const skip = (pageNumber - 1) * limitNumber;

    const [watches, total] = await Promise.all([
      Watch.find(filter)
        .sort(sortOrder)
        .skip(skip)
        .limit(limitNumber)
        .lean(),

      Watch.countDocuments(filter),
    ]);

    res.json({
      watches,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total,
        totalPages: Math.ceil(total / limitNumber),
      },
    });
  } catch (error) {
    console.error("Failed to retrieve watches:", error);

    res.status(500).json({
      message: "Failed to retrieve watches",
    });
  }
});

// GET /api/watches/meta/brands
// Retrieve all available brands
router.get("/meta/brands", async (req, res) => {
  try {
    const brands = await Watch.distinct("brand");

    const normalizedBrands = [
      ...new Set(
        brands.map(
          (brand) =>
            brand.charAt(0).toUpperCase() +
            brand.slice(1).toLowerCase()
        )
      ),
    ].sort();

    res.json(normalizedBrands);
  } catch (error) {
    console.error("Failed to retrieve brands:", error);

    res.status(500).json({
      message: "Failed to retrieve brands",
    });
  }
});

// GET /api/watches/meta/models
// Retrieve available models, optionally filtered by brand
router.get("/meta/models", async (req, res) => {
  try {
    const { brand = "" } = req.query;

    if (typeof brand !== "string") {
      return res.status(400).json({
        message: "Invalid brand parameter",
      });
    }

    const filter = {};

    if (brand.trim()) {
      filter.brand = new RegExp(
        `^${escapeRegex(brand.trim())}$`,
        "i"
      );
    }

    const models = await Watch.distinct("model", filter);

    res.json(models.sort());
  } catch (error) {
    console.error("Failed to retrieve models:", error);

    res.status(500).json({
      message: "Failed to retrieve models",
    });
  }
});

// GET /api/watches/meta/movements
// Retrieve all available movement types
router.get("/meta/movements", async (req, res) => {
  try {
    const movements = await Watch.distinct("movements");

    const validMovements = movements.filter(
      (movement) =>
        typeof movement === "string" &&
        movement.trim().length > 0
    );

    res.json(validMovements.sort());
  } catch (error) {
    console.error("Failed to retrieve movements:", error);

    res.status(500).json({
      message: "Failed to retrieve movements",
    });
  }
});

// GET /api/watches/meta/case-materials
// Retrieve all available case materials
router.get("/meta/case-materials", async (req, res) => {
  try {
    const materials = await Watch.distinct("caseMaterials");

    const validMaterials = materials.filter(
      (material) =>
        typeof material === "string" &&
        material.trim().length > 0
    );

    res.json(validMaterials.sort());
  } catch (error) {
    console.error("Failed to retrieve case materials:", error);

    res.status(500).json({
      message: "Failed to retrieve case materials",
    });
  }
});

// GET /api/watches/meta/bracelet-materials
// Retrieve all available bracelet materials
router.get("/meta/bracelet-materials", async (req, res) => {
  try {
    const materials = await Watch.distinct("braceletMaterials");

    const validMaterials = materials.filter(
      (material) =>
        typeof material === "string" &&
        material.trim().length > 0
    );

    res.json(validMaterials.sort());
  } catch (error) {
    console.error(
      "Failed to retrieve bracelet materials:",
      error
    );

    res.status(500).json({
      message: "Failed to retrieve bracelet materials",
    });
  }
});

// GET /api/watches/:id
// Retrieve a single watch by MongoDB ID
router.get("/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        message: "Invalid watch ID",
      });
    }

    const watch = await Watch.findById(req.params.id);

    if (!watch) {
      return res.status(404).json({
        message: "Watch not found",
      });
    }

    res.json(watch);
  } catch (error) {
    res.status(500).json({
      message: "Failed to retrieve watch",
    });
  }
});

module.exports = router;