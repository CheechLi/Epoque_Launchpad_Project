import getWatchImage from "../utils/getWatchImage";
import PriceDistribution from "../components/PriceDistribution";
import PricingDataIndicator from "../components/PricingDataIndicator";
import { useEffect, useState } from "react";
import { Link, useParams, useLocation } from "react-router-dom";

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
  return Array.isArray(values) && values.length > 0 ? values.join(", ") : "N/A";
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
        const response = await fetch(`${API_URL}/${id}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          const data = await response.json();
          throw new Error(data.message || "Failed to retrieve watch");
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
    <main className="container watch-detail-page">
      <Link
        to={fromRecommendations ? "/recommend" : "/explore"}
        className="detail-back-link"
      >
        {fromRecommendations
          ? "← Back to Recommendations"
          : "← Back to Explore"}
      </Link>

      {loading && <p role="status">Loading watch details...</p>}

      {error && (
        <div className="detail-section" role="alert">
          <h2>Unable to load watch</h2>
          <p>{error}</p>
        </div>
      )}

      {!loading && !error && watch && (
        <div className="watch-detail">
          {/* Product overview */}
          <section className="detail-overview">
            <div className="detail-visual">
              {getWatchImage(watch) ? (
                <img
                  className="detail-image"
                  src={getWatchImage(watch)}
                  alt={`${watch.brand} ${watch.model}`}
                />
              ) : (
                <div className="detail-image-placeholder">
                  <svg viewBox="0 0 120 160" fill="none" aria-hidden="true">
                    <rect
                      x="43"
                      y="4"
                      width="34"
                      height="152"
                      rx="10"
                      stroke="currentColor"
                      strokeWidth="2"
                    />

                    <circle
                      cx="60"
                      cy="80"
                      r="43"
                      fill="var(--color-neutral-soft)"
                      stroke="currentColor"
                      strokeWidth="2"
                    />

                    <circle
                      cx="60"
                      cy="80"
                      r="35"
                      stroke="currentColor"
                      strokeWidth="1.5"
                    />

                    <path
                      d="M60 58V80L76 90"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />

                    <circle cx="60" cy="80" r="3" fill="currentColor" />

                    <rect
                      x="103"
                      y="74"
                      width="6"
                      height="12"
                      rx="2"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>

                  <span>Product image unavailable</span>
                </div>
              )}
            </div>

            <div className="detail-overview-content">
              <span className="home-section-eyebrow">{watch.brand}</span>

              <h1>{watch.model || watch.name}</h1>

              <p className="detail-reference">Reference {watch.reference}</p>

              <div className="detail-primary-price">
                <span>Historical median price</span>

                <strong>{formatPrice(watch.priceMedian)}</strong>

                <small>Based on historical source data</small>
              </div>

              <PricingDataIndicator sampleCount={watch.sampleCount} />

              <dl className="detail-quick-specs">
                <dt>Movement</dt>
                <dd>{formatList(watch.movements)}</dd>

                <dt>Case material</dt>
                <dd>{formatList(watch.caseMaterials)}</dd>

                <dt>Bracelet material</dt>
                <dd>{formatList(watch.braceletMaterials)}</dd>
              </dl>

              <Link to="/recommend" className="home-outline-cta">
                Find Your Match
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </section>

          {/* Historical pricing */}
          <section className="detail-section detail-pricing-section">
            <span className="home-section-eyebrow">Understand the value</span>

            <h2>Historical pricing.</h2>

            <p className="detail-section-description">
              Explore the historical price range and distribution for this
              reference.
            </p>

            <PriceDistribution watch={watch} />

            <div className="price-grid">
              <div>
                <span>Historical Low</span>
                <strong>{formatPrice(watch.priceLow)}</strong>
              </div>

              <div>
                <span>25th Percentile</span>
                <strong>{formatPrice(watch.priceP25)}</strong>
              </div>

              <div>
                <span>75th Percentile</span>
                <strong>{formatPrice(watch.priceP75)}</strong>
              </div>

              <div>
                <span>Historical High</span>
                <strong>{formatPrice(watch.priceHigh)}</strong>
              </div>
            </div>

            <p className="data-note">
              Prices are derived from historical source data and do not
              represent live market quotations.
            </p>
          </section>

          {/* Technical specifications */}
          <section className="detail-section detail-specifications-section">
            <span className="home-section-eyebrow">The finer details</span>

            <h2>Watch specifications.</h2>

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
              <dd>{formatList(watch.sizes?.map((size) => `${size} mm`))}</dd>

              <dt>Reported Conditions</dt>
              <dd>{formatList(watch.conditions)}</dd>

              <dt>Gender Category</dt>
              <dd>{formatList(watch.sex)}</dd>

              <dt>Observed Year Range</dt>
              <dd>
                {watch.yearMin != null && watch.yearMax != null
                  ? watch.yearMin === watch.yearMax
                    ? watch.yearMin
                    : `${watch.yearMin}–${watch.yearMax}`
                  : "N/A"}
              </dd>
            </dl>

            <p className="data-note">
              Reported sizes may include different watch dimensions and are not
              necessarily case diameters. Reported attributes may come from
              different historical listings of the same reference.
            </p>
          </section>

          {/* Data attribution */}
          <section className="detail-section detail-source-section">
            <div>
              <span className="home-section-eyebrow">Data transparency</span>

              <h2>Behind the data.</h2>

              <p>
                Historical pricing and specifications provided by Space City
                Timepieces.
              </p>
            </div>

            {watch.sourceUrl && (
              <a
                href={watch.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="home-outline-cta"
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
