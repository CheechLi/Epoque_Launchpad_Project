import PriceDistribution from "../components/PriceDistribution";
import { useEffect, useState } from "react";
import {Link, useParams, useLocation,} from "react-router-dom";

const API_URL = "http://localhost:5001/api/watches";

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

function WatchDetail() {
  const { id } = useParams();
  const location = useLocation();
  const fromRecommendations = location.state?.from === "/recommend";

  const [watch, setWatch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Retrieve individual watch data
  useEffect(() => {
    const controller = new AbortController();

    async function fetchWatch() {
      setLoading(true);
      setError("");
      setWatch(null);

      try {
        const response = await fetch(
          `${API_URL}/${id}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          const data = await response.json();
          throw new Error(
            data.message || "Failed to retrieve watch"
          );
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setWatch(data);
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchWatch();

    return () => controller.abort();
  }, [id]);

  return (
    <main className="container">
      <h1>Époque</h1>
      <p>Discover your time.</p>

      <Link
      to={fromRecommendations ? "/recommend" : "/"}
      className="back-link"
      >
      {fromRecommendations
          ? "← Back to Recommendations"
          : "← Back to Explore"}
      </Link>

      {loading && <p>Loading watch details...</p>}

      {error && (
        <div className="detail-section">
          <h2>Unable to Load Watch</h2>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && watch && (
        <div className="watch-detail">
          {/* Watch Header */}
          <header className="detail-header">
            <h2>
              {watch.name || `${watch.brand} ${watch.model}`}
            </h2>

            <p>Reference: {watch.reference}</p>
          </header>

          {/* Watch Image */}
          {watch.imageUrl ? (
            <img
              className="detail-image"
              src={watch.imageUrl}
              alt={`${watch.brand} ${watch.model}`}
            />
          ) : (
            <div className="detail-image-placeholder">
              Image unavailable
            </div>
          )}

          {/* Historical Pricing */}
          <section className="detail-section">
            <h3>Historical Pricing</h3>

            <div className="median-price">
              {formatPrice(watch.priceMedian)}
            </div>

            <p>Historical Median Price</p>
            <PriceDistribution watch={watch} />

            <div className="price-grid">
              <div>
                <span>Historical Low</span>
                <strong>{formatPrice(watch.priceLow)}</strong>
              </div>

              <div>
                <span>Historical High</span>
                <strong>{formatPrice(watch.priceHigh)}</strong>
              </div>

              <div>
                <span>25th Percentile</span>
                <strong>{formatPrice(watch.priceP25)}</strong>
              </div>

              <div>
                <span>75th Percentile</span>
                <strong>{formatPrice(watch.priceP75)}</strong>
              </div>
            </div>

            <p>
              Source Sample Count: {watch.sampleCount ?? "N/A"}
            </p>

            <p className="data-note">
              Prices are derived from historical source data
              and do not represent live market quotations.
            </p>

            {Number.isFinite(watch.sampleCount) &&
              watch.sampleCount < 10 && (
                <p className="data-note">
                  Limited sample size. Pricing estimates
                  should be interpreted with caution.
                </p>
              )}
          </section>

          {/* Watch Specifications */}
          <section className="detail-section">
            <h3>Watch Specifications</h3>

            <dl className="specification-list">
              <dt>Brand</dt>
              <dd>{watch.brand || "N/A"}</dd>

              <dt>Model</dt>
              <dd>{watch.model || "N/A"}</dd>

              <dt>Reference</dt>
              <dd>{watch.reference || "N/A"}</dd>

              <dt>Movement</dt>
              <dd>{formatList(watch.movements)}</dd>

              <dt>Case Material</dt>
              <dd>{formatList(watch.caseMaterials)}</dd>

              <dt>Bracelet Material</dt>
              <dd>{formatList(watch.braceletMaterials)}</dd>

              <dt>Reported Sizes</dt>
              <dd>
                {formatList(
                  watch.sizes?.map((size) => `${size} mm`)
                )}
              </dd>

              <dt>Reported Conditions</dt>
              <dd>{formatList(watch.conditions)}</dd>

              <dt>Gender Category</dt>
              <dd>{formatList(watch.sex)}</dd>

              <dt>Observed Year Range</dt>
              <dd>
                {watch.yearMin != null &&
                watch.yearMax != null
                  ? watch.yearMin === watch.yearMax
                    ? watch.yearMin
                    : `${watch.yearMin}–${watch.yearMax}`
                  : "N/A"}
              </dd>
            </dl>

            <p className="data-note">
              Reported sizes may include different watch
              dimensions and are not necessarily case diameters.
            </p>
          </section>

          {/* Data Source */}
          <section className="detail-section">
            <h3>Data Source</h3>

            <p>Space City Timepieces</p>

            {watch.sourceUrl && (
              <a
                href={watch.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                View Source Data ↗
              </a>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default WatchDetail;