import getWatchImage from "../utils/getWatchImage";
import { Link } from "react-router-dom";
import ScoreBreakdown from "./ScoreBreakdown";
import PricingDataIndicator from "./PricingDataIndicator";

function formatPrice(value) {
  return Number.isFinite(value)
    ? value.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      })
    : "N/A";
}

function formatList(values) {
  return Array.isArray(values) && values.length > 0 ? values.join(", ") : "N/A";
}

function RecommendationCard({ result, rank }) {
  const {
    watch,
    score,
    matchedPreferences = [],
    partiallyMatchedPreferences = [],
    unmatchedPreferences = [],
    unknownPreferences = [],
    scoreBreakdown = [],
    budgetStatus = null,
  } = result;

  // Separate confirmed mismatches from missing data
  const confirmedMismatches = unmatchedPreferences.filter(
    (preference) =>
      !unknownPreferences.includes(preference) &&
      !partiallyMatchedPreferences.includes(preference),
  );

  // Retrieve detailed partial-match explanations
  const partialMatchDetails = scoreBreakdown.filter(
    (criterion) => criterion.status === "partially_matched",
  );

  const isWithinBudget = budgetStatus?.status === "within_budget";

  return (
    <article
      className={`recommendation-card ${
        rank === 1 ? "recommendation-card-top" : ""
      }`}
    >
      {/* Ranking and Match Score */}
      <div className="recommendation-card-header">
        <span className="recommendation-rank">
          {rank === 1
            ? "No. 01 — Top Match"
            : `No. ${String(rank).padStart(2, "0")}`}
        </span>

        <span className="match-score">
          {score != null
            ? `${score}% Match`
            : isWithinBudget
              ? "Within Budget"
              : "Not Scored"}
        </span>
      </div>

      {/* Watch Image */}
      {getWatchImage(watch) ? (
        <img
          className="recommendation-image"
          src={getWatchImage(watch)}
          alt={`${watch.brand} ${watch.model}`}
          loading="lazy"
        />
      ) : (
        <div className="recommendation-image-placeholder">
          Image unavailable
        </div>
      )}

      {/* Watch Information */}
      <span className="recommendation-brand">{watch.brand}</span>

      <h3>{watch.model || watch.name}</h3>

      <p className="recommendation-reference">Reference: {watch.reference}</p>

      {/* Match Score Visualization */}
      {score != null && (
        <div
          className="match-track"
          role="progressbar"
          aria-label="Preference match score"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="match-fill" style={{ width: `${score}%` }} />
        </div>
      )}

      {/* Historical Pricing */}
      <div className="recommendation-price">
        <small>Historical Median Price</small>
        <strong>{formatPrice(watch.priceMedian)}</strong>
      </div>

      {/* Budget Eligibility */}
      {isWithinBudget && (
        <div className="budget-indicator">
          <strong>✓ Within Budget</strong>

          <span>Maximum budget: {formatPrice(budgetStatus.maxPrice)}</span>

          <small>
            {budgetStatus.remainingBudget === 0
              ? "Exactly at your maximum budget"
              : `${formatPrice(
                  budgetStatus.remainingBudget,
                )} below your maximum budget`}
          </small>
        </div>
      )}

      {/* Historical Pricing Data Indicator */}
      <PricingDataIndicator sampleCount={watch.sampleCount} />

      {/* Technical Specifications */}
      <dl className="recommendation-specifications">
        <dt>Movement</dt>
        <dd>{formatList(watch.movements)}</dd>

        <dt>Case Material</dt>
        <dd>{formatList(watch.caseMaterials)}</dd>

        <dt>Bracelet Material</dt>
        <dd>{formatList(watch.braceletMaterials)}</dd>
      </dl>

      {/* Matched Preferences */}
      {matchedPreferences.length > 0 && (
        <div className="preference-matches">
          <h4>Matched Preferences</h4>

          {matchedPreferences.map((preference) => (
            <p className="matched-preference" key={preference}>
              ✓ {preference}
            </p>
          ))}
        </div>
      )}

      {/* Partially Matched Preferences */}
      {partiallyMatchedPreferences.length > 0 && (
        <div className="preference-matches">
          <h4>Partially Matched Preferences</h4>

          {partiallyMatchedPreferences.map((preference) => {
            const detail = partialMatchDetails.find(
              (criterion) =>
                `${criterion.criterion}: ${criterion.preference}` ===
                preference,
            );

            return (
              <div className="partial-preference-item" key={preference}>
                <p className="partially-matched-preference">◐ {preference}</p>

                {detail && (
                  <>
                    <small className="partial-preference-explanation">
                      {detail.explanation}
                    </small>

                    <small className="partial-preference-points">
                      {detail.earnedPoints} / {detail.possiblePoints} points
                    </small>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmed Preference Mismatches */}
      {confirmedMismatches.length > 0 && (
        <div className="preference-matches">
          <h4>Not Matched</h4>

          {confirmedMismatches.map((preference) => (
            <p className="unmatched-preference" key={preference}>
              — {preference}
            </p>
          ))}
        </div>
      )}

      {/* Missing Specification Data */}
      {unknownPreferences.length > 0 && (
        <div className="preference-matches">
          <h4>Information Unavailable</h4>

          {unknownPreferences.map((preference) => (
            <p className="unknown-preference" key={preference}>
              ? {preference}
            </p>
          ))}
        </div>
      )}

      {/* Budget-Only Recommendations */}
      {score == null && isWithinBudget && (
        <p className="data-note">
          No additional preferences selected. This watch is recommended based on
          your maximum budget.
        </p>
      )}

      {/* Detailed Recommendation Explanation */}
      <ScoreBreakdown result={result} />

      {/* Watch Detail Navigation */}
      <Link
        to={`/watches/${watch._id}`}
        state={{ from: "/recommend" }}
        className="recommendation-detail-link"
      >
        View Watch Details →
      </Link>
    </article>
  );
}

export default RecommendationCard;
