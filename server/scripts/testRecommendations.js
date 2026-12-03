const assert = require("node:assert/strict");

const {
  scoreWatch,
  rankWatches,
  diversifyRecommendations,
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

// ========================================
// Recommendation tests
// ========================================

const recommendations = rankWatches(watches, preferences);

console.table(
  recommendations.map((result) => ({
    brand: result.watch.brand,
    model: result.watch.model,
    price: result.watch.priceMedian,
    score: result.score,
    matched: result.matchedPreferences.length,
  })),
);

// Test exact preference matching
assert.equal(recommendations[0].watch.brand, "Omega");
assert.equal(recommendations[0].score, 100);

// Test partial preference matching
assert.equal(recommendations[1].score, 62);
assert.equal(recommendations[2].score, 46);

// Test budget exclusion
assert.equal(scoreWatch(watches[0], { maxPrice: 1000 }), null);

// Test case-insensitive matching
assert.equal(scoreWatch(watches[0], { brand: "omega" }).score, 100);

// Test missing specifications
assert.equal(
  scoreWatch(watches[2], {
    braceletMaterial: "Steel",
  }).score,
  0,
);

// Test unspecified preferences
assert.equal(scoreWatch(watches[0], {}).score, null);

// Test invalid budget
assert.throws(() => scoreWatch(watches[0], { maxPrice: -100 }));

console.log("All recommendation tests passed!");

// ========================================
// Explainability tests
// ========================================

const missingDataResult = scoreWatch(watches[2], {
  braceletMaterial: "Steel",
});

assert.equal(missingDataResult.scoreBreakdown[0].status, "unknown");

assert.equal(missingDataResult.unknownPreferences.length, 1);

const mismatchResult = scoreWatch(watches[0], {
  movement: "Quartz",
});

assert.equal(mismatchResult.scoreBreakdown[0].status, "not_matched");

assert.equal(mismatchResult.unknownPreferences.length, 0);

const matchedResult = scoreWatch(watches[0], {
  movement: "Automatic",
});

assert.equal(matchedResult.scoreBreakdown[0].status, "matched");

assert.equal(matchedResult.scoreBreakdown[0].earnedPoints, 20);

const fullResult = scoreWatch(watches[0], preferences);

assert.equal(fullResult.scoreBreakdown.length, 4);

assert.equal(
  fullResult.scoreBreakdown.reduce((sum, item) => sum + item.earnedPoints, 0),
  fullResult.earnedPoints,
);

assert.equal(
  fullResult.scoreBreakdown.reduce((sum, item) => sum + item.possiblePoints, 0),
  fullResult.possiblePoints,
);

assert.equal(scoreWatch(watches[0], {}).scoreBreakdown.length, 0);

console.log("All explainability tests passed!");

// ========================================
// Recommendation diversity tests
// ========================================

const diversityResults = [
  {
    watch: { brand: "Rolex", model: "Datejust 36" },
    score: 100,
  },
  {
    watch: { brand: "Rolex", model: "Datejust 36" },
    score: 100,
  },
  {
    watch: { brand: "Rolex", model: "Explorer" },
    score: 100,
  },
  {
    watch: { brand: "Rolex", model: "Submariner" },
    score: 100,
  },
  {
    watch: { brand: "Omega", model: "Speedmaster" },
    score: 90,
  },
];

// Test 1: Prioritize distinct models
const diversified = diversifyRecommendations(diversityResults, 3);

assert.deepEqual(
  diversified.map((result) => result.watch.model),
  ["Datejust 36", "Explorer", "Submariner"],
);

// Test 2: Allow duplicates when necessary
const expanded = diversifyRecommendations(diversityResults, 4);

assert.equal(expanded.length, 4);
assert.equal(expanded[3].watch.model, "Datejust 36");

// Test 3: Preserve score priority
const fullResults = diversifyRecommendations(diversityResults, 5);

assert.deepEqual(
  fullResults.map((result) => result.score),
  [100, 100, 100, 100, 90],
);

// Test 4: Handle empty results
assert.deepEqual(diversifyRecommendations([], 10), []);

// Test 5: Handle fewer watches than requested
assert.equal(diversifyRecommendations(diversityResults, 10).length, 5);

// Test 6: Normalize brand and model names
const normalizedResults = diversifyRecommendations(
  [
    {
      watch: { brand: "Rolex", model: "Explorer" },
      score: 100,
    },
    {
      watch: { brand: "rolex", model: " explorer " },
      score: 100,
    },
    {
      watch: { brand: "Rolex", model: "Submariner" },
      score: 100,
    },
  ],
  2,
);

assert.equal(normalizedResults[1].watch.model, "Submariner");

console.log("All diversity tests passed!");

// ========================================
// Budget refinement tests
// ========================================

// Test 1: Budget-only searches have no match score
const budgetOnlyResult = scoreWatch(watches[0], {
  maxPrice: 10000,
});

assert.equal(budgetOnlyResult.score, null);
assert.equal(budgetOnlyResult.earnedPoints, 0);
assert.equal(budgetOnlyResult.possiblePoints, 0);
assert.equal(budgetOnlyResult.scoreBreakdown.length, 0);

// Test 2: Budget eligibility is recorded separately
assert.deepEqual(budgetOnlyResult.budgetStatus, {
  status: "within_budget",
  maxPrice: 10000,
  actualPrice: 5929,
  remainingBudget: 4071,
});

// Test 3: Budget does not inflate preference scores
const withBudget = scoreWatch(watches[1], preferences);

const { maxPrice, ...preferencesWithoutBudget } = preferences;

const withoutBudget = scoreWatch(watches[1], preferencesWithoutBudget);

assert.equal(withBudget.score, withoutBudget.score);
assert.equal(withBudget.earnedPoints, withoutBudget.earnedPoints);
assert.equal(withBudget.possiblePoints, withoutBudget.possiblePoints);

// Test 4: All four soft preferences total 65 points
assert.equal(fullResult.earnedPoints, 65);
assert.equal(fullResult.possiblePoints, 65);
assert.equal(fullResult.score, 100);

// Test 5: Budget is not a weighted criterion
assert.equal(
  fullResult.scoreBreakdown.some((item) => item.criterion === "Budget"),
  false,
);

// Test 6: Watches exactly at the budget are eligible
const exactBudgetResult = scoreWatch(watches[0], {
  maxPrice: 5929,
});

assert.equal(exactBudgetResult.budgetStatus.remainingBudget, 0);

// Test 7: Over-budget watches remain excluded
assert.equal(scoreWatch(watches[0], { maxPrice: 5928 }), null);

// Test 8: No budget means no budget status
assert.equal(withoutBudget.budgetStatus, null);

// Test 9: Invalid prices are excluded when budget is set
for (const priceMedian of [undefined, null, NaN, Infinity, -1]) {
  assert.equal(
    scoreWatch({ ...watches[0], priceMedian }, { maxPrice: 10000 }),
    null,
  );
}

// Test 10: Invalid budgets are rejected
for (const maxPrice of [-1, NaN, Infinity, "10000"]) {
  assert.throws(() => scoreWatch(watches[0], { maxPrice }));
}

// Test 11: Budget-only ranking excludes expensive watches
const budgetRanked = rankWatches(watches, {
  maxPrice: 6000,
});

assert.equal(budgetRanked.length, 2);

assert.ok(
  budgetRanked.every(
    (result) => result.score === null && result.watch.priceMedian <= 6000,
  ),
);

// Test 12: Budget-only results support diversity
const budgetDiversified = diversifyRecommendations(budgetRanked, 2);

assert.equal(budgetDiversified.length, 2);

assert.ok(budgetDiversified.every((result) => result.score === null));

console.log("All budget refinement tests passed!");

// ========================================
// Intelligent tie-breaking tests
// ========================================

const tieBreakingWatches = [
  {
    _id: "watch-a",
    brand: "Omega",
    model: "Geneve",
    priceMedian: 790,
    sampleCount: 2,
    movements: ["Automatic"],
  },
  {
    _id: "watch-b",
    brand: "Omega",
    model: "Seamaster",
    priceMedian: 1200,
    sampleCount: 12,
    movements: ["Automatic"],
  },
  {
    _id: "watch-c",
    brand: "Omega",
    model: "Speedmaster",
    priceMedian: 3500,
    sampleCount: 48,
    movements: ["Automatic"],
  },
  {
    _id: "watch-d",
    brand: "Omega",
    model: "Aqua Terra",
    priceMedian: 5929,
    sampleCount: 77,
    movements: ["Automatic"],
  },
];

// Test 1: Larger sample counts rank higher
const sampleRanked = rankWatches(tieBreakingWatches, {
  brand: "Omega",
});

assert.deepEqual(
  sampleRanked.map((result) => result.watch.sampleCount),
  [77, 48, 12, 2],
);

// Test 2: Higher match scores take priority
const scoreRanked = rankWatches(
  [
    {
      ...tieBreakingWatches[0],
      brand: "Omega",
      sampleCount: 1,
    },
    {
      ...tieBreakingWatches[1],
      brand: "Rolex",
      sampleCount: 1000,
    },
  ],
  { brand: "Omega" },
);

assert.equal(scoreRanked[0].watch.brand, "Omega");
assert.equal(scoreRanked[0].score, 100);

// Test 3: Fewer unknown specifications rank higher
const unknownRanked = rankWatches(
  [
    {
      ...tieBreakingWatches[0],
      movements: [],
      sampleCount: 100,
    },
    {
      ...tieBreakingWatches[1],
      movements: ["Quartz"],
      sampleCount: 10,
    },
  ],
  { movement: "Automatic" },
);

assert.equal(unknownRanked[0].watch._id, "watch-b");
assert.equal(unknownRanked[0].unknownPreferences.length, 0);

// Test 4: Lower price breaks equal sample counts
const priceRanked = rankWatches(
  [
    {
      ...tieBreakingWatches[0],
      sampleCount: 50,
    },
    {
      ...tieBreakingWatches[1],
      sampleCount: 50,
    },
  ],
  { brand: "Omega" },
);

assert.equal(priceRanked[0].watch.priceMedian, 790);

// Test 5: Unique IDs provide deterministic ordering
const idRanked = rankWatches(
  [
    {
      ...tieBreakingWatches[0],
      _id: "watch-z",
    },
    {
      ...tieBreakingWatches[0],
      _id: "watch-a",
    },
  ],
  { brand: "Omega" },
);

assert.equal(idRanked[0].watch._id, "watch-a");

// Test 6: Missing or invalid sample counts are handled
const missingSampleRanked = rankWatches(
  [
    { ...tieBreakingWatches[0], sampleCount: undefined },
    { ...tieBreakingWatches[1], sampleCount: -1 },
    { ...tieBreakingWatches[2], sampleCount: NaN },
    { ...tieBreakingWatches[3], sampleCount: 77 },
  ],
  { brand: "Omega" },
);

assert.equal(missingSampleRanked[0].watch.sampleCount, 77);
assert.equal(missingSampleRanked.length, 4);

// Test 7: Budget remains a strict constraint
const constrainedRanked = rankWatches(tieBreakingWatches, {
  maxPrice: 2000,
  brand: "Omega",
});

assert.equal(constrainedRanked.length, 2);
assert.equal(constrainedRanked[0].watch.model, "Seamaster");

assert.ok(
  constrainedRanked.every((result) => result.watch.priceMedian <= 2000),
);

// Test 8: Budget-only searches support tie-breaking
const budgetOnlyRanked = rankWatches(tieBreakingWatches, { maxPrice: 6000 });

assert.equal(budgetOnlyRanked[0].watch.sampleCount, 77);

assert.ok(budgetOnlyRanked.every((result) => result.score === null));

// Test 9: Diversity preserves refined ranking
const refinedDiversified = diversifyRecommendations(sampleRanked, 3);

assert.deepEqual(
  refinedDiversified.map((result) => result.watch.sampleCount),
  [77, 48, 12],
);

console.log("All tie-breaking tests passed!");
