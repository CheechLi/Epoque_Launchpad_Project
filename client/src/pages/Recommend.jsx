import RecommendationCard from "../components/RecommendationCard";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

const API_URL = "http://localhost:5001/api";

const FIELDS = [
  {
    key: "brand",
    label: "Preferred Brand",
    endpoint: "brands",
  },
  {
    key: "movement",
    label: "Preferred Movement",
    endpoint: "movements",
  },
  {
    key: "caseMaterial",
    label: "Preferred Case Material",
    endpoint: "case-materials",
  },
  {
    key: "braceletMaterial",
    label: "Preferred Bracelet Material",
    endpoint: "bracelet-materials",
  },
];

const INITIAL_PREFERENCES = {
  maxPrice: "",
  preferredMinPrice: "",
  preferredMaxPrice: "",
  brand: "",
  movement: "",
  caseMaterial: "",
  braceletMaterial: "",
};

function Recommend() {
  const [preferences, setPreferences] = useState(INITIAL_PREFERENCES);

  const [options, setOptions] = useState({});
  const [optionsLoading, setOptionsLoading] = useState(true);
  const [optionsError, setOptionsError] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState(null);

  // Retrieve available preferences from MongoDB
  useEffect(() => {
    const controller = new AbortController();

    async function fetchOptions() {
      try {
        const entries = await Promise.all(
          FIELDS.map(async (field) => {
            const response = await fetch(
              `${API_URL}/watches/meta/${field.endpoint}`,
              { signal: controller.signal },
            );

            if (!response.ok) {
              throw new Error(`Failed to load ${field.label}`);
            }

            const data = await response.json();

            return [field.key, data];
          }),
        );

        if (!controller.signal.aborted) {
          setOptions(Object.fromEntries(entries));
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setOptionsError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setOptionsLoading(false);
        }
      }
    }

    fetchOptions();

    return () => controller.abort();
  }, []);

  // Update an individual preference
  function updatePreference(key, value) {
    setPreferences((previous) => ({
      ...previous,
      [key]: value,
    }));

    setResults(null);
    setError("");
  }

  // Submit preferences to the recommendation API
  async function handleSubmit(event) {
    event.preventDefault();

    setLoading(true);
    setError("");
    setResults(null);

    try {
      const payload = {
        brand: preferences.brand,
        movement: preferences.movement,
        caseMaterial: preferences.caseMaterial,
        braceletMaterial: preferences.braceletMaterial,
        limit: 10,
      };

      // Validate the optional strict maximum budget
      if (preferences.maxPrice !== "") {
        const budget = Number(preferences.maxPrice);

        if (!Number.isFinite(budget) || budget < 0) {
          throw new Error("Enter a valid maximum budget.");
        }

        payload.maxPrice = budget;
      }

      // Determine whether a preferred range was entered
      const hasPreferredMinimum = preferences.preferredMinPrice !== "";

      const hasPreferredMaximum = preferences.preferredMaxPrice !== "";

      const hasPreferredRange = hasPreferredMinimum || hasPreferredMaximum;

      // Validate the optional preferred price range
      if (hasPreferredRange) {
        if (!hasPreferredMinimum || !hasPreferredMaximum) {
          throw new Error("Enter both a preferred minimum and maximum price.");
        }

        const preferredMinimum = Number(preferences.preferredMinPrice);

        const preferredMaximum = Number(preferences.preferredMaxPrice);

        if (
          !Number.isFinite(preferredMinimum) ||
          !Number.isFinite(preferredMaximum) ||
          preferredMinimum < 0 ||
          preferredMaximum < 0
        ) {
          throw new Error("Enter a valid preferred price range.");
        }

        if (preferredMinimum > preferredMaximum) {
          throw new Error("Preferred minimum cannot exceed preferred maximum.");
        }

        if (
          payload.maxPrice !== undefined &&
          preferredMaximum > payload.maxPrice
        ) {
          throw new Error(
            "Preferred price range cannot exceed maximum budget.",
          );
        }

        payload.preferredMinPrice = preferredMinimum;
        payload.preferredMaxPrice = preferredMaximum;
      }

      // Require at least one valid preference
      const hasPreferences =
        payload.maxPrice !== undefined ||
        hasPreferredRange ||
        FIELDS.some((field) => preferences[field.key].trim() !== "");

      if (!hasPreferences) {
        throw new Error("Please provide at least one preference.");
      }

      // Request personalized recommendations
      const response = await fetch(`${API_URL}/recommendations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to generate recommendations");
      }

      setResults(data);
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  // Reset all preferences and recommendation results
  function handleReset() {
    setPreferences({ ...INITIAL_PREFERENCES });
    setResults(null);
    setError("");
  }

  return (
    <main className="container">
      <h1>Époque</h1>
      <p>Discover your time.</p>

      <Link to="/explore" className="back-link">
        ← Back to Explore
      </Link>

      <section className="recommendation-section">
        <h2>Find Your Perfect Watch</h2>

        <p>
          Tell us your preferences and discover watches that match your
          interests and budget.
        </p>

        {optionsLoading && <p>Loading available preferences...</p>}

        {optionsError && <p>Error: {optionsError}</p>}

        <form className="recommendation-form" onSubmit={handleSubmit}>
          <fieldset disabled={loading}>
            {/* Strict maximum budget */}
            <div className="preference-field">
              <label htmlFor="maxPrice">Maximum Budget (USD)</label>

              <input
                id="maxPrice"
                type="number"
                min="0"
                step="0.01"
                placeholder="e.g. 10000"
                value={preferences.maxPrice}
                onChange={(event) =>
                  updatePreference("maxPrice", event.target.value)
                }
              />

              <small>
                Watches with historical median prices above this amount will be
                excluded. Leave blank if you have no budget limit.
              </small>
            </div>

            {/* Optional preferred price range */}
            <div
              className="preferred-price-section"
              role="group"
              aria-labelledby="preferred-price-heading"
            >
              <h3 id="preferred-price-heading">
                Preferred Price Range (Optional)
              </h3>

              <div className="preferred-price-inputs">
                <div className="preference-field">
                  <label htmlFor="preferredMinPrice">
                    Preferred Minimum (USD)
                  </label>

                  <input
                    id="preferredMinPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 4000"
                    value={preferences.preferredMinPrice}
                    onChange={(event) =>
                      updatePreference("preferredMinPrice", event.target.value)
                    }
                  />
                </div>

                <div className="preference-field">
                  <label htmlFor="preferredMaxPrice">
                    Preferred Maximum (USD)
                  </label>

                  <input
                    id="preferredMaxPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 7000"
                    value={preferences.preferredMaxPrice}
                    onChange={(event) =>
                      updatePreference("preferredMaxPrice", event.target.value)
                    }
                  />
                </div>
              </div>

              <small className="preferred-price-note">
                Watches closer to your preferred price range receive higher
                match scores. Watches outside this range may still be
                recommended if they satisfy your maximum budget.
              </small>
            </div>

            {/* Categorical preferences */}
            {FIELDS.map((field) => (
              <div className="preference-field" key={field.key}>
                <label htmlFor={field.key}>{field.label}</label>

                <select
                  id={field.key}
                  value={preferences[field.key]}
                  disabled={optionsLoading || Boolean(optionsError)}
                  onChange={(event) =>
                    updatePreference(field.key, event.target.value)
                  }
                >
                  <option value="">No preference</option>

                  {(options[field.key] || []).map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </div>
            ))}

            {/* Form actions */}
            <div className="recommendation-actions">
              <button type="submit" disabled={loading}>
                {loading ? "Finding your watches..." : "Find My Watch"}
              </button>

              <button type="button" onClick={handleReset}>
                Reset Preferences
              </button>
            </div>
          </fieldset>
        </form>

        {error && <p role="alert">Error: {error}</p>}

        {/* Personalized recommendation results */}
        {results && (
          <section className="recommendation-results">
            <div className="recommendation-results-header">
              <h2>Your Personalized Recommendations</h2>

              <p>
                Showing {results.totalReturned} of {results.totalEligible}{" "}
                eligible watches
              </p>

              <p className="data-note">
                Ranked according to your selected preferences. Prices are
                historical estimates, and match scores represent preference
                alignment rather than predicted satisfaction.
              </p>
            </div>

            {results.recommendations.length === 0 ? (
              <div className="detail-section">
                <h3>No Watches Found</h3>

                <p>
                  Try increasing your maximum budget to discover more watches.
                </p>
              </div>
            ) : (
              <div className="recommendation-grid">
                {results.recommendations.map((result, index) => (
                  <RecommendationCard
                    key={result.watch._id}
                    result={result}
                    rank={index + 1}
                  />
                ))}
              </div>
            )}
          </section>
        )}
      </section>
    </main>
  );
}

export default Recommend;
