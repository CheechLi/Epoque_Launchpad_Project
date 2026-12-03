const assert = require("node:assert/strict");

const {
  scoreWatch,
  rankWatches,
} = require("../services/recommendationService");

const watches = [
  {
    brand: "Omega",
    model: "Seamaster Aqua Terra",
    priceMedian: 5929,
    movements: ["Automatic"],
    caseMaterials: ["Steel"],
    braceletMaterials: ["Steel"],
  },
  {
    brand: "Rolex",
    model: "Datejust 36",
    priceMedian: 8500,
    movements: ["Automatic"],
    caseMaterials: ["Steel"],
    braceletMaterials: ["Steel"],
  },
  {
    brand: "Seiko",
    model: "5 Sports",
    priceMedian: 699,
    movements: ["Automatic"],
    caseMaterials: ["Steel"],
    braceletMaterials: [],
  },
];

const preferences = {
  maxPrice: 10000,
  brand: "Omega",
  movement: "Automatic",
  caseMaterial: "Steel",
  braceletMaterial: "Steel",
};

const recommendations = rankWatches(
  watches,
  preferences
);

console.table(
  recommendations.map((result) => ({
    brand: result.watch.brand,
    model: result.watch.model,
    price: result.watch.priceMedian,
    score: result.score,
    matched: result.matchedPreferences.length,
  }))
);

// Test exact preference matching
assert.equal(recommendations[0].watch.brand, "Omega");
assert.equal(recommendations[0].score, 100);

// Test partial preference matching
assert.equal(recommendations[1].score, 75);
assert.equal(recommendations[2].score, 65);

// Test budget exclusion
assert.equal(
  scoreWatch(watches[0], { maxPrice: 1000 }),
  null
);

// Test case-insensitive matching
assert.equal(
  scoreWatch(watches[0], { brand: "omega" }).score,
  100
);

// Test missing specifications
assert.equal(
  scoreWatch(watches[2], {
    braceletMaterial: "Steel",
  }).score,
  0
);

// Test unspecified preferences
assert.equal(
  scoreWatch(watches[0], {}).score,
  null
);

// Test invalid budget
assert.throws(() =>
  scoreWatch(watches[0], { maxPrice: -100 })
);

console.log("All recommendation tests passed!");


// Explainability tests

const missingDataResult = scoreWatch(watches[2], {
  braceletMaterial: "Steel",
});

assert.equal(
  missingDataResult.scoreBreakdown[0].status,
  "unknown"
);

assert.equal(
  missingDataResult.unknownPreferences.length,
  1
);

const mismatchResult = scoreWatch(watches[0], {
  movement: "Quartz",
});

assert.equal(
  mismatchResult.scoreBreakdown[0].status,
  "not_matched"
);

assert.equal(
  mismatchResult.unknownPreferences.length,
  0
);

const matchedResult = scoreWatch(watches[0], {
  movement: "Automatic",
});

assert.equal(
  matchedResult.scoreBreakdown[0].status,
  "matched"
);

assert.equal(
  matchedResult.scoreBreakdown[0].earnedPoints,
  20
);

const fullResult = scoreWatch(
  watches[0],
  preferences
);

assert.equal(fullResult.scoreBreakdown.length, 5);

assert.equal(
  fullResult.scoreBreakdown.reduce(
    (sum, item) => sum + item.earnedPoints,
    0
  ),
  fullResult.earnedPoints
);

assert.equal(
  fullResult.scoreBreakdown.reduce(
    (sum, item) => sum + item.possiblePoints,
    0
  ),
  fullResult.possiblePoints
);

assert.equal(
  scoreWatch(watches[0], {}).scoreBreakdown.length,
  0
);

console.log("All explainability tests passed!");
