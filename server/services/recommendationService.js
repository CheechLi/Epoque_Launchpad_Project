const WEIGHTS = {
  brand: 25,
  movement: 20,
  caseMaterial: 10,
  braceletMaterial: 10,
};

// Normalize strings for consistent comparisons
function normalize(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

// Retrieve usable specification values
function getAvailableValues(values) {
  const candidates = Array.isArray(values) ? values : [values];

  return candidates.filter((value) => normalize(value) !== "");
}

// Evaluate an individual preference
function evaluatePreference(values, preference) {
  const availableValues = getAvailableValues(values);

  if (availableValues.length === 0) {
    return "unknown";
  }

  const matched = availableValues.some(
    (value) => normalize(value) === normalize(preference),
  );

  return matched ? "matched" : "not_matched";
}

// Calculate an individual watch's recommendation score
function scoreWatch(watch, preferences = {}) {
  let earnedPoints = 0;
  let possiblePoints = 0;

  const matchedPreferences = [];
  const unmatchedPreferences = [];
  const unknownPreferences = [];
  const scoreBreakdown = [];

  // Budget is a strict eligibility requirement
  let budgetStatus = null;

  if (preferences.maxPrice !== undefined && preferences.maxPrice !== null) {
    if (!Number.isFinite(preferences.maxPrice) || preferences.maxPrice < 0) {
      throw new Error("Invalid maximum budget");
    }

    if (
      !Number.isFinite(watch.priceMedian) ||
      watch.priceMedian < 0 ||
      watch.priceMedian > preferences.maxPrice
    ) {
      return null;
    }

    budgetStatus = {
      status: "within_budget",
      maxPrice: preferences.maxPrice,
      actualPrice: watch.priceMedian,
      remainingBudget: preferences.maxPrice - watch.priceMedian,
    };
  }

  const criteria = [
    {
      preference: preferences.brand,
      values: watch.brand,
      weight: WEIGHTS.brand,
      label: "Brand",
    },
    {
      preference: preferences.movement,
      values: watch.movements,
      weight: WEIGHTS.movement,
      label: "Movement",
    },
    {
      preference: preferences.caseMaterial,
      values: watch.caseMaterials,
      weight: WEIGHTS.caseMaterial,
      label: "Case material",
    },
    {
      preference: preferences.braceletMaterial,
      values: watch.braceletMaterials,
      weight: WEIGHTS.braceletMaterial,
      label: "Bracelet material",
    },
  ];

  for (const criterion of criteria) {
    if (!normalize(criterion.preference)) {
      continue;
    }

    possiblePoints += criterion.weight;

    const status = evaluatePreference(criterion.values, criterion.preference);

    const description = `${criterion.label}: ${criterion.preference}`;

    let points = 0;
    let explanation = "";

    if (status === "matched") {
      points = criterion.weight;
      earnedPoints += points;

      matchedPreferences.push(description);

      explanation =
        `The reported ${criterion.label.toLowerCase()} ` +
        `includes your preferred ${criterion.preference}.`;
    } else if (status === "unknown") {
      unknownPreferences.push(description);

      // Preserve compatibility with existing frontend
      unmatchedPreferences.push(description);

      explanation = `${criterion.label} information is unavailable.`;
    } else {
      unmatchedPreferences.push(description);

      explanation =
        `The reported ${criterion.label.toLowerCase()} ` +
        `does not include ${criterion.preference}.`;
    }

    scoreBreakdown.push({
      criterion: criterion.label,
      preference: criterion.preference,
      actualValues: getAvailableValues(criterion.values),
      status,
      earnedPoints: points,
      possiblePoints: criterion.weight,
      explanation,
    });
  }

  const score =
    possiblePoints > 0
      ? Math.round((earnedPoints / possiblePoints) * 100)
      : null;

  return {
    watch,
    score,
    earnedPoints,
    possiblePoints,
    matchedPreferences,
    unmatchedPreferences,
    unknownPreferences,
    scoreBreakdown,
    budgetStatus,
  };
}

// Rank eligible watches by recommendation score
// Rank eligible watches by recommendation quality
function rankWatches(watches, preferences = {}) {
  return watches
    .map((watch) => scoreWatch(watch, preferences))
    .filter((result) => result !== null)
    .sort((a, b) => {
      // Priority 1: Higher preference match score
      const scoreDifference = (b.score ?? 0) - (a.score ?? 0);

      if (scoreDifference !== 0) {
        return scoreDifference;
      }

      // Priority 2: Fewer unknown specifications
      const unknownDifference =
        a.unknownPreferences.length - b.unknownPreferences.length;

      if (unknownDifference !== 0) {
        return unknownDifference;
      }

      // Priority 3: Larger historical sample count
      const sampleA =
        Number.isFinite(a.watch.sampleCount) && a.watch.sampleCount > 0
          ? a.watch.sampleCount
          : 0;

      const sampleB =
        Number.isFinite(b.watch.sampleCount) && b.watch.sampleCount > 0
          ? b.watch.sampleCount
          : 0;

      if (sampleA !== sampleB) {
        return sampleB - sampleA;
      }

      // Priority 4: Lower historical median price
      const priceA = Number.isFinite(a.watch.priceMedian)
        ? a.watch.priceMedian
        : Infinity;

      const priceB = Number.isFinite(b.watch.priceMedian)
        ? b.watch.priceMedian
        : Infinity;

      if (priceA !== priceB) {
        return priceA - priceB;
      }

      // Priority 5: Deterministic ordering
      return String(a.watch._id ?? "").localeCompare(String(b.watch._id ?? ""));
    });
}

function diversifyRecommendations(rankedWatches, limit = 10) {
  const selected = [];
  const seenModels = new Set();

  let index = 0;

  while (index < rankedWatches.length && selected.length < limit) {
    const score = rankedWatches[index].score;
    const group = [];

    while (
      index < rankedWatches.length &&
      rankedWatches[index].score === score
    ) {
      group.push(rankedWatches[index]);
      index++;
    }

    const deferred = [];

    for (const result of group) {
      const modelKey = `${normalize(result.watch.brand)}::${normalize(result.watch.model)}`;

      if (seenModels.has(modelKey)) {
        deferred.push(result);
      } else {
        selected.push(result);
        seenModels.add(modelKey);
      }

      if (selected.length === limit) {
        return selected;
      }
    }

    for (const result of deferred) {
      selected.push(result);

      if (selected.length === limit) {
        return selected;
      }
    }
  }

  return selected;
}

module.exports = {
  WEIGHTS,
  scoreWatch,
  rankWatches,
  diversifyRecommendations,
};
