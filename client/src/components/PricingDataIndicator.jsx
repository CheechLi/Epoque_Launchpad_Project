function PricingDataIndicator({ sampleCount }) {
  if (
    !Number.isInteger(sampleCount) ||
    sampleCount <= 0
  ) {
    return (
      <div className="pricing-data-indicator unknown">
        Historical sample count unavailable
      </div>
    );
  }

  let level;
  let label;

  if (sampleCount >= 30) {
    level = "larger";
    label = "Larger source sample";
  } else if (sampleCount >= 10) {
    level = "moderate";
    label = "Moderate source sample";
  } else {
    level = "limited";
    label = "Limited source sample";
  }

  return (
    <div className={`pricing-data-indicator ${level}`}>
      <strong>{label}</strong>

      <span>
        {sampleCount} historical source{" "}
        {sampleCount === 1 ? "sample" : "samples"}
      </span>

      {level === "limited" && (
        <small>
          Interpret historical price estimates
          with additional caution.
        </small>
      )}
    </div>
  );
}

export default PricingDataIndicator;