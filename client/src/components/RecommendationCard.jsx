import ScoreBreakdown from "./ScoreBreakdown";
import PricingDataIndicator from "./PricingDataIndicator";
import { Link } from "react-router-dom";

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
  return Array.isArray(values) && values.length > 0
    ? values.join(", ")
    : "N/A";
}

function RecommendationCard({ result, rank }) {
  const {
    watch,
    score,
    matchedPreferences = [],
    unmatchedPreferences = [],
    unknownPreferences = [],
  } = result;

  const confirmedMismatches =
  unmatchedPreferences.filter(
    (preference) =>
      !unknownPreferences.includes(preference)
  );

  return (
    <article className="recommendation-card">
      {/* Ranking and Match Score */}
      <div className="recommendation-card-header">
        <span className="recommendation-rank">
          #{rank} Recommendation
        </span>

        <span className="match-score">
          {score != null ? `${score}% Match` : "N/A"}
        </span>
      </div>

      {/* Watch Image */}
      {watch.imageUrl ? (
        <img
          className="recommendation-image"
          src={watch.imageUrl}
          alt={`${watch.brand} ${watch.model}`}
          loading="lazy"
        />
      ) : (
        <div className="recommendation-image-placeholder">
          Image unavailable
        </div>
      )}

      {/* Watch Information */}
      <h3>
        {watch.name || `${watch.brand} ${watch.model}`}
      </h3>

      <p className="recommendation-reference">
        Reference: {watch.reference}
      </p>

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
          <div
            className="match-fill"
            style={{ width: `${score}%` }}
          />
        </div>
      )}

      {/* Historical Pricing */}
      <div className="recommendation-price">
        <small>Historical Median Price</small>
        <strong>{formatPrice(watch.priceMedian)}</strong>
      </div>

      <PricingDataIndicator
        sampleCount={watch.sampleCount}
      />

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
            <p
              className="matched-preference"
              key={preference}
            >
              ✓ {preference}
            </p>
          ))}
        </div>
      )}

    {/* Confirmed Preference Mismatches */}
    {confirmedMismatches.length > 0 && (
    <div className="preference-matches">
        <h4>Not Matched</h4>

        {confirmedMismatches.map((preference) => (
        <p
            className="unmatched-preference"
            key={preference}
        >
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
        <p
            className="unknown-preference"
            key={preference}
        >
            ? {preference}
        </p>
        ))}
    </div>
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