const STATUS_LABELS = {
  matched: "Matched",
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
                {earnedPoints}/{possiblePoints} points
              </span>
            </div>

            {scoreBreakdown.map((item) => (
              <div className="breakdown-criterion" key={item.criterion}>
                <div className="breakdown-header">
                  <strong>{item.criterion}</strong>

                  <span>
                    {item.earnedPoints}/{item.possiblePoints} pts
                  </span>
                </div>

                <div
                  className="breakdown-track"
                  role="progressbar"
                  aria-label={`${item.criterion} score`}
                  aria-valuenow={item.earnedPoints}
                  aria-valuemin={0}
                  aria-valuemax={item.possiblePoints}
                >
                  <div
                    className="breakdown-fill"
                    style={{
                      width: `${
                        (item.earnedPoints / item.possiblePoints) * 100
                      }%`,
                    }}
                  />
                </div>

                <span className={`breakdown-status ${item.status}`}>
                  {STATUS_LABELS[item.status]}
                </span>

                <p>{item.explanation}</p>
              </div>
            ))}

            <p className="data-note">
              Only selected preferences contribute to your match score. Missing
              specifications receive no matching points.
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
