const STATUS_LABELS = {
  matched: "Matched",
  partially_matched: "Partially matched",
  not_matched: "Not matched",
  unknown: "Information unavailable",
};

function formatPrice(value) {
  return Number.isFinite(value)
    ? value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      })
    : "N/A";
}

function formatPoints(value) {
  return Number.isFinite(value)
    ? value.toLocaleString("en-US", {
        maximumFractionDigits: 2,
      })
    : "0";
}

function ScoreBreakdown({ result }) {
  const {
    score,
    earnedPoints,
    possiblePoints,
    scoreBreakdown = [],
    budgetStatus = null,
  } = result;

  const isWithinBudget = budgetStatus?.status === "within_budget";

  const hasScoredPreferences =
    score != null && possiblePoints > 0 && scoreBreakdown.length > 0;

  const hasPreferredPriceRange = scoreBreakdown.some(
    (item) => item.criterion === "Preferred price range",
  );

  if (!hasScoredPreferences && !isWithinBudget) {
    return null;
  }

  return (
    <details className="score-breakdown">
      <summary>Why this watch?</summary>

      <div className="score-breakdown-content">
        {/* Budget Eligibility */}
        {isWithinBudget && (
          <div className="breakdown-budget">
            <h4>Budget Eligibility</h4>

            <span className="breakdown-status matched">✓ Within budget</span>

            <dl className="budget-details">
              <dt>Maximum budget</dt>
              <dd>{formatPrice(budgetStatus.maxPrice)}</dd>

              <dt>Historical median price</dt>
              <dd>{formatPrice(budgetStatus.actualPrice)}</dd>

              <dt>Remaining budget</dt>
              <dd>{formatPrice(budgetStatus.remainingBudget)}</dd>
            </dl>

            <p className="data-note">
              Budget is a mandatory eligibility requirement and does not
              contribute to your match score.
            </p>
          </div>
        )}

        {/* Preference Match Score */}
        {hasScoredPreferences ? (
          <>
            <div className="breakdown-total">
              <strong>{score}% Match</strong>

              <span>
                {formatPoints(earnedPoints)}/{formatPoints(possiblePoints)}{" "}
                points
              </span>
            </div>

            {/* Individual Preference Criteria */}
            {scoreBreakdown.map((item) => {
              const percentage =
                item.possiblePoints > 0
                  ? Math.min(
                      100,
                      Math.max(
                        0,
                        (item.earnedPoints / item.possiblePoints) * 100,
                      ),
                    )
                  : 0;

              const isPriceRange = item.criterion === "Preferred price range";

              return (
                <div className="breakdown-criterion" key={item.criterion}>
                  <div className="breakdown-header">
                    <strong>{item.criterion}</strong>

                    <span>
                      {formatPoints(item.earnedPoints)}/
                      {formatPoints(item.possiblePoints)} pts
                    </span>
                  </div>

                  {/* Preferred and Actual Prices */}
                  {isPriceRange && (
                    <dl className="breakdown-price-details">
                      <dt>Preferred range</dt>
                      <dd>{item.preference}</dd>

                      <dt>Historical median</dt>
                      <dd>
                        {item.actualValues?.length > 0
                          ? item.actualValues.join(", ")
                          : "Unavailable"}
                      </dd>
                    </dl>
                  )}

                  {/* Individual Criterion Progress */}
                  <div
                    className="breakdown-track"
                    role="progressbar"
                    aria-label={`${item.criterion} score`}
                    aria-valuenow={item.earnedPoints}
                    aria-valuemin={0}
                    aria-valuemax={item.possiblePoints}
                  >
                    <div
                      className={`breakdown-fill ${item.status}`}
                      style={{
                        width: `${percentage}%`,
                      }}
                    />
                  </div>

                  {/* Preference Match Status */}
                  <span className={`breakdown-status ${item.status}`}>
                    {STATUS_LABELS[item.status] || "Status unavailable"}
                  </span>

                  <p>{item.explanation}</p>
                </div>
              );
            })}

            {/* Preferred Price Range Explanation */}
            {hasPreferredPriceRange && (
              <div className="breakdown-price-note">
                <h4>How Price Matching Works</h4>

                <p className="data-note">
                  Watches within your preferred price range receive full
                  price-matching points. Watches outside the range receive fewer
                  points as their historical median price moves farther away.
                </p>

                <p className="data-note">
                  Watches outside your preferred range remain eligible unless
                  they exceed your maximum budget.
                </p>
              </div>
            )}

            {/* Scoring Transparency */}
            <p className="data-note">
              Only selected preferences contribute to your match score. Missing
              preference information receives no matching points.
            </p>

            <p className="data-note">
              Reported attributes may come from different historical listings of
              the same reference.
            </p>
          </>
        ) : (
          <div className="budget-only-explanation">
            <h4>Preference Matching</h4>

            <p className="data-note">
              No additional preferences were selected, so a match percentage has
              not been calculated.
            </p>
          </div>
        )}
      </div>
    </details>
  );
}

export default ScoreBreakdown;
