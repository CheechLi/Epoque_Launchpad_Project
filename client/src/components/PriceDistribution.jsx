function PriceDistribution({ watch }) {
  const {
    priceLow,
    priceP25,
    priceMedian,
    priceP75,
    priceHigh,
  } = watch;

  const prices = [
    priceLow,
    priceP25,
    priceMedian,
    priceP75,
    priceHigh,
  ];

  // Validate historical price statistics
  const validPrices =
    prices.every(
      (price) => Number.isFinite(price) && price >= 0
    ) &&
    prices.every(
      (price, index) =>
        index === 0 || price >= prices[index - 1]
    );

  if (!validPrices) {
    return (
      <p className="data-note">
        Price distribution unavailable.
      </p>
    );
  }

  const range = priceHigh - priceLow;

  if (range === 0) {
    return (
      <p className="data-note">
        No variation in reported historical prices.
      </p>
    );
  }

  const position = (price) =>
    ((price - priceLow) / range) * 100;

  const formatPrice = (price) =>
    price.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    });

  return (
    <div className="price-distribution">
      <h4>Historical Price Distribution</h4>

      <div
        className="distribution-track"
        role="img"
        aria-label={
          `Historical low ${formatPrice(priceLow)}, ` +
          `25th percentile ${formatPrice(priceP25)}, ` +
          `median ${formatPrice(priceMedian)}, ` +
          `75th percentile ${formatPrice(priceP75)}, ` +
          `historical high ${formatPrice(priceHigh)}`
        }
      >
        <div
          className="distribution-iqr"
          style={{
            left: `${position(priceP25)}%`,
            width: `${
              position(priceP75) - position(priceP25)
            }%`,
          }}
        />

        <div
          className="distribution-median"
          style={{
            left: `${position(priceMedian)}%`,
          }}
        />
      </div>

      <div className="distribution-labels">
        <span>{formatPrice(priceLow)}</span>
        <span>{formatPrice(priceHigh)}</span>
      </div>

      <div className="distribution-legend">
        <span>
          <i className="legend-median" />
          Median
        </span>

        <span>
          <i className="legend-iqr" />
          Middle 50%
        </span>
      </div>
    </div>
  );
}

export default PriceDistribution;