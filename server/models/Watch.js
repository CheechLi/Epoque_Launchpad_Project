const mongoose = require("mongoose");

const watchSchema = new mongoose.Schema(
  {
    // Watch identification
    brand: {
      type: String,
      required: true,
      trim: true,
    },

    model: {
      type: String,
      required: true,
      trim: true,
    },

    reference: {
      type: String,
      required: true,
      trim: true,
    },

    name: String,

    // Historical pricing
    priceMedian: Number,
    priceLow: Number,
    priceHigh: Number,
    priceP25: Number,
    priceP75: Number,
    sampleCount: Number,

    // Watch specifications
    movements: [String],
    caseMaterials: [String],
    braceletMaterials: [String],
    sizes: [Number],

    // Additional attributes
    conditions: [String],
    sex: [String],

    // Production years
    yearMin: Number,
    yearMax: Number,

    // External resources
    imageUrl: String,
    sourceUrl: String,
  },
  { timestamps: true }
);

// Prevent duplicate watch references within the same brand
watchSchema.index(
  { brand: 1, reference: 1 },
  { unique: true }
);

module.exports = mongoose.model("Watch", watchSchema);