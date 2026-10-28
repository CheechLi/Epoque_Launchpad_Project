
const mongoose = require("mongoose");

const watchSchema = new mongoose.Schema(
  {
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

    priceMedian: Number,
    priceLow: Number,
    priceHigh: Number,

    movements: [String],
    caseMaterials: [String],
    sizes: [Number],

    yearMin: Number,
    yearMax: Number,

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