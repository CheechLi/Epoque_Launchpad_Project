const assert = require("node:assert/strict");

const API_URL = "http://localhost:5001/api";
const ENDPOINT = `${API_URL}/recommendations`;

let passed = 0;
let failed = 0;

// Send a recommendation request
async function requestRecommendations(preferences) {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(preferences),
    signal: AbortSignal.timeout(15000),
  });

  const data = await response.json();

  return {
    status: response.status,
    data,
  };
}

// Execute an individual integration test
async function test(name, callback) {
  try {
    await callback();

    passed++;
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(`      ${error.message}`);
  }
}

// Validate successful response structure
function validateResponse(data) {
  assert.ok(data.preferences);

  assert.ok(Number.isInteger(data.totalEligible));
  assert.ok(Number.isInteger(data.totalReturned));

  assert.ok(data.totalEligible >= 0);
  assert.ok(data.totalReturned >= 0);

  assert.ok(Array.isArray(data.recommendations));

  assert.equal(data.totalReturned, data.recommendations.length);

  assert.ok(data.totalReturned <= data.totalEligible);

  const ids = new Set();

  for (const result of data.recommendations) {
    assert.ok(result.watch);
    assert.ok(result.watch._id);

    assert.ok(!ids.has(result.watch._id));
    ids.add(result.watch._id);

    assert.ok(Array.isArray(result.matchedPreferences));
    assert.ok(Array.isArray(result.partiallyMatchedPreferences));
    assert.ok(Array.isArray(result.unmatchedPreferences));
    assert.ok(Array.isArray(result.unknownPreferences));
    assert.ok(Array.isArray(result.scoreBreakdown));

    assert.ok(Number.isFinite(result.earnedPoints));
    assert.ok(Number.isFinite(result.possiblePoints));

    assert.ok(result.earnedPoints >= 0);
    assert.ok(result.possiblePoints >= 0);

    assert.ok(result.earnedPoints <= result.possiblePoints);

    if (result.possiblePoints === 0) {
      assert.equal(result.score, null);
      assert.equal(result.earnedPoints, 0);
      assert.equal(result.scoreBreakdown.length, 0);
    } else {
      assert.equal(
        result.score,
        Math.round((result.earnedPoints / result.possiblePoints) * 100),
      );
    }

    // Verify that breakdown totals match the overall score
    const breakdownEarned = result.scoreBreakdown.reduce(
      (total, item) => total + item.earnedPoints,
      0,
    );

    const breakdownPossible = result.scoreBreakdown.reduce(
      (total, item) => total + item.possiblePoints,
      0,
    );

    assert.ok(Math.abs(breakdownEarned - result.earnedPoints) < 0.000001);

    assert.equal(breakdownPossible, result.possiblePoints);

    for (const item of result.scoreBreakdown) {
      assert.ok(
        ["matched", "partially_matched", "not_matched", "unknown"].includes(
          item.status,
        ),
      );

      assert.ok(Number.isFinite(item.earnedPoints));
      assert.ok(Number.isFinite(item.possiblePoints));

      assert.ok(item.earnedPoints >= 0);
      assert.ok(item.possiblePoints > 0);

      assert.ok(item.earnedPoints <= item.possiblePoints);

      assert.ok(
        typeof item.explanation === "string" && item.explanation.length > 0,
      );
    }
  }
}

// Validate an expected HTTP 400 response
async function expectBadRequest(preferences, message) {
  const { status, data } = await requestRecommendations(preferences);

  assert.equal(status, 400);

  assert.equal(typeof data.message, "string");

  if (message) {
    assert.equal(data.message, message);
  }
}

async function runTests() {
  console.log("\nÉpoque Recommendation API Tests");
  console.log("================================\n");

  // Verify server availability
  try {
    const response = await fetch(`${API_URL}/health`, {
      signal: AbortSignal.timeout(5000),
    });

    assert.ok(response.ok);

    console.log("Backend health check passed.\n");
  } catch (error) {
    console.error("Backend is unavailable.");
    console.error("Start the Express server before running these tests.");
    process.exitCode = 1;
    return;
  }

  // ========================================
  // Successful Requests
  // ========================================

  await test("Brand-only recommendation request", async () => {
    const { status, data } = await requestRecommendations({
      brand: "Omega",
      limit: 10,
    });

    assert.equal(status, 200);
    validateResponse(data);

    assert.ok(data.totalReturned > 0);

    for (const result of data.recommendations) {
      assert.equal(result.possiblePoints, 25);
      assert.equal(result.budgetStatus, null);
    }
  });

  await test("Budget-only recommendation request", async () => {
    const { status, data } = await requestRecommendations({
      maxPrice: 6000,
      limit: 10,
    });

    assert.equal(status, 200);
    validateResponse(data);

    assert.ok(data.totalReturned > 0);

    for (const result of data.recommendations) {
      assert.equal(result.score, null);
      assert.equal(result.possiblePoints, 0);

      assert.ok(result.watch.priceMedian <= 6000);

      assert.equal(result.budgetStatus.status, "within_budget");

      assert.equal(result.budgetStatus.maxPrice, 6000);

      assert.equal(result.budgetStatus.actualPrice, result.watch.priceMedian);

      assert.equal(
        result.budgetStatus.remainingBudget,
        6000 - result.watch.priceMedian,
      );
    }
  });

  await test("Combined recommendation preferences", async () => {
    const { status, data } = await requestRecommendations({
      maxPrice: 10000,
      preferredMinPrice: 4000,
      preferredMaxPrice: 7000,
      brand: "Omega",
      movement: "Automatic",
      caseMaterial: "Steel",
      braceletMaterial: "Steel",
      limit: 10,
    });

    assert.equal(status, 200);
    validateResponse(data);

    assert.ok(data.totalReturned > 0);

    for (const result of data.recommendations) {
      assert.equal(result.possiblePoints, 85);

      assert.ok(result.watch.priceMedian <= 10000);

      assert.equal(result.scoreBreakdown.length, 5);

      assert.ok(
        !result.scoreBreakdown.some((item) => item.criterion === "Budget"),
      );
    }
  });

  // ========================================
  // Preferred Price Range
  // ========================================

  await test("Preferred price range without budget", async () => {
    const { status, data } = await requestRecommendations({
      preferredMinPrice: 4000,
      preferredMaxPrice: 7000,
      limit: 20,
    });

    assert.equal(status, 200);
    validateResponse(data);

    assert.ok(data.totalReturned > 0);

    for (const result of data.recommendations) {
      assert.equal(result.possiblePoints, 20);
      assert.equal(result.budgetStatus, null);

      const price = result.watch.priceMedian;
      const item = result.scoreBreakdown[0];

      assert.equal(item.criterion, "Preferred price range");

      if (price >= 4000 && price <= 7000) {
        assert.equal(item.status, "matched");
        assert.equal(item.earnedPoints, 20);
        assert.equal(result.score, 100);
      }
    }
  });

  await test("Exact preferred price is supported", async () => {
    const { status, data } = await requestRecommendations({
      preferredMinPrice: 3000,
      preferredMaxPrice: 3000,
      limit: 50,
    });

    assert.equal(status, 200);
    validateResponse(data);

    assert.ok(data.totalReturned > 0);

    for (const result of data.recommendations) {
      const price = result.watch.priceMedian;
      const distance = Math.abs(price - 3000);

      const expectedPoints =
        Math.round(20 * Math.max(0, 1 - distance / 1000) * 100) / 100;

      const item = result.scoreBreakdown[0];

      assert.equal(item.earnedPoints, expectedPoints);

      const expectedStatus =
        distance === 0
          ? "matched"
          : expectedPoints > 0
            ? "partially_matched"
            : "not_matched";

      assert.equal(item.status, expectedStatus);

      if (expectedStatus === "partially_matched") {
        assert.equal(result.partiallyMatchedPreferences.length, 1);

        assert.equal(result.unmatchedPreferences.length, 0);
      }
    }
  });

  await test("Preferred range does not exclude watches", async () => {
    const budgetOnly = await requestRecommendations({
      maxPrice: 10000,
      limit: 1,
    });

    const withRange = await requestRecommendations({
      maxPrice: 10000,
      preferredMinPrice: 4000,
      preferredMaxPrice: 7000,
      limit: 1,
    });

    assert.equal(budgetOnly.status, 200);
    assert.equal(withRange.status, 200);

    assert.equal(budgetOnly.data.totalEligible, withRange.data.totalEligible);
  });

  // ========================================
  // Ranking and Limits
  // ========================================

  await test("Recommendations are ranked by match score", async () => {
    const { status, data } = await requestRecommendations({
      brand: "Omega",
      movement: "Automatic",
      preferredMinPrice: 3000,
      preferredMaxPrice: 5000,
      limit: 50,
    });

    assert.equal(status, 200);
    validateResponse(data);

    const results = data.recommendations;

    assert.ok(results.length > 0);

    for (let i = 1; i < results.length; i++) {
      assert.ok(results[i - 1].score >= results[i].score);
    }
  });

  await test("Recommendation ranking is deterministic", async () => {
    const preferences = {
      brand: "Omega",
      movement: "Automatic",
      maxPrice: 10000,
      limit: 10,
    };

    const first = await requestRecommendations(preferences);

    const second = await requestRecommendations(preferences);

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);

    assert.ok(first.data.totalReturned > 0);

    assert.deepEqual(
      first.data.recommendations.map((result) => result.watch._id),
      second.data.recommendations.map((result) => result.watch._id),
    );
  });

  await test("Custom recommendation limit", async () => {
    const { status, data } = await requestRecommendations({
      brand: "Omega",
      limit: 3,
    });

    assert.equal(status, 200);
    validateResponse(data);

    assert.equal(data.totalReturned, Math.min(3, data.totalEligible));
  });

  await test("Default recommendation limit", async () => {
    const { status, data } = await requestRecommendations({
      brand: "Omega",
    });

    assert.equal(status, 200);
    validateResponse(data);

    assert.equal(data.totalReturned, Math.min(10, data.totalEligible));
  });

  await test("Maximum supported recommendation limit", async () => {
    const { status, data } = await requestRecommendations({
      brand: "Omega",
      limit: 50,
    });

    assert.equal(status, 200);
    validateResponse(data);

    assert.equal(data.totalReturned, Math.min(50, data.totalEligible));
  });

  // ========================================
  // Empty Results
  // ========================================

  await test("No eligible watches returns an empty result", async () => {
    const { status, data } = await requestRecommendations({
      maxPrice: 1,
    });

    assert.equal(status, 200);
    validateResponse(data);

    assert.equal(data.totalEligible, 0);
    assert.equal(data.totalReturned, 0);

    assert.deepEqual(data.recommendations, []);
  });

  // ========================================
  // Invalid Requests
  // ========================================

  await test("Reject empty preferences", async () => {
    await expectBadRequest({}, "Provide at least one preference");
  });

  await test("Reject whitespace-only preferences", async () => {
    await expectBadRequest({
      brand: "   ",
    });
  });

  await test("Reject negative maximum budget", async () => {
    await expectBadRequest({
      maxPrice: -100,
    });
  });

  await test("Reject string maximum budget", async () => {
    await expectBadRequest({
      maxPrice: "10000",
    });
  });

  await test("Reject null maximum budget", async () => {
    await expectBadRequest({
      maxPrice: null,
    });
  });

  await test("Reject missing preferred maximum", async () => {
    await expectBadRequest(
      {
        preferredMinPrice: 4000,
      },
      "Both preferred price range boundaries are required",
    );
  });

  await test("Reject missing preferred minimum", async () => {
    await expectBadRequest(
      {
        preferredMaxPrice: 7000,
      },
      "Both preferred price range boundaries are required",
    );
  });

  await test("Reject reversed preferred range", async () => {
    await expectBadRequest(
      {
        preferredMinPrice: 7000,
        preferredMaxPrice: 4000,
      },
      "Preferred minimum cannot exceed preferred maximum",
    );
  });

  await test("Reject negative preferred price", async () => {
    await expectBadRequest({
      preferredMinPrice: -100,
      preferredMaxPrice: 5000,
    });
  });

  await test("Reject string preferred price", async () => {
    await expectBadRequest({
      preferredMinPrice: "4000",
      preferredMaxPrice: 7000,
    });
  });

  await test("Reject range exceeding maximum budget", async () => {
    await expectBadRequest(
      {
        maxPrice: 5000,
        preferredMinPrice: 4000,
        preferredMaxPrice: 7000,
      },
      "Preferred price range cannot exceed maximum budget",
    );
  });

  await test("Reject invalid categorical preference", async () => {
    await expectBadRequest({
      brand: 123,
    });
  });

  await test("Reject excessively long preference", async () => {
    await expectBadRequest({
      brand: "a".repeat(101),
    });
  });

  await test("Reject zero recommendation limit", async () => {
    await expectBadRequest({
      brand: "Omega",
      limit: 0,
    });
  });

  await test("Reject excessive recommendation limit", async () => {
    await expectBadRequest({
      brand: "Omega",
      limit: 51,
    });
  });

  await test("Reject fractional recommendation limit", async () => {
    await expectBadRequest({
      brand: "Omega",
      limit: 2.5,
    });
  });

  await test("Reject string recommendation limit", async () => {
    await expectBadRequest({
      brand: "Omega",
      limit: "10",
    });
  });

  await test("Reject array request body", async () => {
    await expectBadRequest([]);
  });

  // ========================================
  // Final Results
  // ========================================

  console.log("\n================================");
  console.log("API Integration Test Summary");
  console.log("================================");
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Total:  ${passed + failed}`);

  if (failed > 0) {
    console.error("\nSome API integration tests failed.");
    process.exitCode = 1;
  } else {
    console.log("\nAll API integration tests passed!");
  }
}

runTests().catch((error) => {
  console.error("Unexpected test failure:", error);
  process.exitCode = 1;
});
