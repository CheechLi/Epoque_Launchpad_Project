const STATUS_LABELS = {
  matched: "Matched",
  not_matched: "Not matched",
  unknown: "Information unavailable",
};

function ScoreBreakdown({ result }) {
  const {
    score,
    earnedPoints,
    possiblePoints,
    scoreBreakdown = [],
  } = result;

  if (scoreBreakdown.length === 0) {
    return null;
  }

  return (
    <details className="score-breakdown">
      <summary>Why this watch?</summary>

      <div className="score-breakdown-content">
        <div className="breakdown-total">
          <strong>{score}% Match</strong>

          <span>
            {earnedPoints}/{possiblePoints} points
          </span>
        </div>

        {scoreBreakdown.map((item) => (
          <div
            className="breakdown-criterion"
            key={item.criterion}
          >
            <div className="breakdown-header">
              <strong>{item.criterion}</strong>

              <span>
                {item.earnedPoints}/
                {item.possiblePoints} pts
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
                    (item.earnedPoints /
                      item.possiblePoints) *
                    100
                  }%`,
                }}
              />
            </div>

            <span
              className={`breakdown-status ${item.status}`}
            >
              {STATUS_LABELS[item.status]}
            </span>

            <p>{item.explanation}</p>
          </div>
        ))}

        <p className="data-note">
          Only selected preferences contribute to
          your match score. Missing specifications
          receive no matching points.
        </p>

        <p className="data-note">
          Reported attributes may come from different
          historical listings of the same reference.
        </p>
      </div>
    </details>
  );
}

export default ScoreBreakdown;