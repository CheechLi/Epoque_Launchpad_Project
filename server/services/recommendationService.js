const WEIGHTS = {
  brand: 25,
  movement: 20,
  caseMaterial: 10,
  braceletMaterial: 10,
  preferredPriceRange: 20,
};

// Minimum distance over which price preference points decline
const MIN_PRICE_TOLERANCE = 1000;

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

// Check whether a valid price is available
function isValidPrice(value) {
  return Number.isFinite(value) && value >= 0;
}

// Format a price for recommendation explanations
function formatPrice(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

// Validate the optional preferred price range
function validatePreferredPriceRange(preferences = {}) {
  const { preferredMinPrice, preferredMaxPrice, maxPrice } = preferences;

  const hasMinimum = preferredMinPrice !== undefined;
  const hasMaximum = preferredMaxPrice !== undefined;

  // No preferred price range was selected
  if (!hasMinimum && !hasMaximum) {
    return null;
  }

  // Both boundaries must be provided
  if (!hasMinimum || !hasMaximum) {
    throw new Error("Both preferred price range boundaries are required");
  }

  if (!isValidPrice(preferredMinPrice) || !isValidPrice(preferredMaxPrice)) {
    throw new Error("Invalid preferred price range");
  }

  if (preferredMinPrice > preferredMaxPrice) {
    throw new Error("Preferred minimum cannot exceed preferred maximum");
  }

  if (
    maxPrice !== undefined &&
    maxPrice !== null &&
    preferredMaxPrice > maxPrice
  ) {
    throw new Error("Preferred price range cannot exceed maximum budget");
  }

  return {
    min: preferredMinPrice,
    max: preferredMaxPrice,
  };
}

// Evaluate how closely a watch matches the preferred price range
function evaluatePriceRange(price, range) {
  const possiblePoints = WEIGHTS.preferredPriceRange;

  if (!isValidPrice(price)) {
    return {
      status: "unknown",
      earnedPoints: 0,
      possiblePoints,
      distance: null,
      explanation: "Historical median price is unavailable.",
    };
  }

  let distance = 0;
  let position = "within";

  if (price < range.min) {
    distance = range.min - price;
    position = "below";
  } else if (price > range.max) {
    distance = price - range.max;
    position = "above";
  }

  // Full points for watches inside the preferred range
  if (distance === 0) {
    return {
      status: "matched",
      earnedPoints: possiblePoints,
      possiblePoints,
      distance: 0,
      explanation:
        `The historical median price of ${formatPrice(price)} ` +
        "is within your preferred price range.",
    };
  }

  // Gradually reduce points outside the preferred range
  const tolerance = Math.max(range.max - range.min, MIN_PRICE_TOLERANCE);

  const rawPoints = possiblePoints * Math.max(0, 1 - distance / tolerance);

  // Round to two decimal places
  const earnedPoints = Math.round(rawPoints * 100) / 100;

  const status = earnedPoints > 0 ? "partially_matched" : "not_matched";

  return {
    status,
    earnedPoints,
    possiblePoints,
    distance,
    explanation:
      `The historical median price of ${formatPrice(price)} ` +
      `is ${formatPrice(distance)} ${position} your preferred ` +
      "price range.",
  };
}

// Calculate an individual watch's recommendation score
function scoreWatch(watch, preferences = {}) {
  let earnedPoints = 0;
  let possiblePoints = 0;

  const matchedPreferences = [];
  const partiallyMatchedPreferences = [];
  const unmatchedPreferences = [];
  const unknownPreferences = [];
  const scoreBreakdown = [];

  let budgetStatus = null;

  // Validate the strict maximum budget
  if (
    preferences.maxPrice !== undefined &&
    preferences.maxPrice !== null &&
    !isValidPrice(preferences.maxPrice)
  ) {
    throw new Error("Invalid maximum budget");
  }

  // Validate the optional preferred price range
  const preferredRange = validatePreferredPriceRange(preferences);

  // Budget remains a strict eligibility requirement
  if (preferences.maxPrice !== undefined && preferences.maxPrice !== null) {
    if (
      !isValidPrice(watch.priceMedian) ||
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

  // Evaluate categorical preferences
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

  // Evaluate the preferred price range as a soft preference
  if (preferredRange !== null) {
    const result = evaluatePriceRange(watch.priceMedian, preferredRange);

    const rangeLabel =
      `${formatPrice(preferredRange.min)} – ` +
      `${formatPrice(preferredRange.max)}`;

    const description = `Preferred price range: ${rangeLabel}`;

    earnedPoints += result.earnedPoints;
    possiblePoints += result.possiblePoints;

    if (result.status === "matched") {
      matchedPreferences.push(description);
    } else if (result.status === "partially_matched") {
      partiallyMatchedPreferences.push(description);
    } else if (result.status === "unknown") {
      unknownPreferences.push(description);
      unmatchedPreferences.push(description);
    } else {
      unmatchedPreferences.push(description);
    }

    scoreBreakdown.push({
      criterion: "Preferred price range",
      preference: rangeLabel,
      actualValues: isValidPrice(watch.priceMedian)
        ? [formatPrice(watch.priceMedian)]
        : [],
      status: result.status,
      earnedPoints: result.earnedPoints,
      possiblePoints: result.possiblePoints,
      explanation: result.explanation,
    });
  }

  // Prevent floating-point artifacts
  earnedPoints = Math.round(earnedPoints * 100) / 100;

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
    partiallyMatchedPreferences,
    unmatchedPreferences,
    unknownPreferences,
    scoreBreakdown,
    budgetStatus,
  };
}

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
      const priceA = isValidPrice(a.watch.priceMedian)
        ? a.watch.priceMedian
        : Infinity;

      const priceB = isValidPrice(b.watch.priceMedian)
        ? b.watch.priceMedian
        : Infinity;

      if (priceA !== priceB) {
        return priceA - priceB;
      }

      // Priority 5: Deterministic ordering
      return String(a.watch._id ?? "").localeCompare(String(b.watch._id ?? ""));
    });
}

// Promote model diversity within equal-score groups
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
      const modelKey =
        `${normalize(result.watch.brand)}::` +
        `${normalize(result.watch.model)}`;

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
  MIN_PRICE_TOLERANCE,
  validatePreferredPriceRange,
  evaluatePriceRange,
  scoreWatch,
  rankWatches,
  diversifyRecommendations,
};
