
const express = require("express");
const mongoose = require("mongoose");
const Watch = require("../models/Watch");

const router = express.Router();

// GET /api/watches
// Search, filter, and paginate watches
router.get("/", async (req, res) => {
  try {
    const {
      search = "",
      brand = "",
      maxPrice,
      page = "1",
      limit = "20",
    } = req.query;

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

    // Escape special regex characters in user input
    const escapeRegex = (value) =>
      value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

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

    if (brand.trim()) {
      filter.brand = new RegExp(
        `^${escapeRegex(brand.trim())}$`,
        "i"
      );
    }

    if (maxPrice !== undefined && maxPrice !== "") {
      const price = Number(maxPrice);

      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({
          message: "Invalid maximum price",
        });
      }

      filter.priceMedian = { $lte: price };
    }

    const skip = (pageNumber - 1) * limitNumber;

    const [watches, total] = await Promise.all([
      Watch.find(filter)
        .sort({ brand: 1, model: 1, reference: 1 })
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

router.get("/meta/brands", async (req, res) => {
    try {
      const brands = await Watch.distinct("brand");
  
      const normalizedBrands = [
        ...new Set(
          brands.map((brand) =>
            brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase()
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