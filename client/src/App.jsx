
import { useEffect, useState } from "react";
import "./App.css";

const API_URL = "http://localhost:5001/api/watches";

function App() {
  const [brands, setBrands] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState("");
  const [watches, setWatches] = useState([]);
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  
  // Fetch available brands from MongoDB
  useEffect(() => {
    const controller = new AbortController();

    async function fetchBrands() {
      try {
        const response = await fetch(
          "http://localhost:5001/api/watches/meta/brands",
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch brands");
        }

        const data = await response.json();

        console.log("Brands received from API:", data);

        setBrands(data);
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Failed to fetch brands:", error);
        }
      }
    }

    fetchBrands();

    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchWatches() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
        });

        if (search.trim()) {
          params.set("search", search.trim());
        }

        if (maxPrice) {
          params.set("maxPrice", maxPrice);
        }

        // Step 3: Send selected brand to backend
        if (selectedBrand) {
          params.set("brand", selectedBrand);
        }

        const response = await fetch(
          `${API_URL}?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch watches");
        }

        const data = await response.json();

        setWatches(data.watches);
        setPagination(data.pagination);
      } catch (error) {
        if (error.name !== "AbortError") {
          setError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchWatches();

    return () => controller.abort();
  }, [search, maxPrice, page, selectedBrand]);

  return (
    <main className="container">
      <h1>Launchpad</h1>
      <p>Discover your next timepiece.</p>

      <h2>Explore Watches</h2>

      
      <section className="filters">
        {/* Search */}
        <input
          type="text"
          placeholder="Search brand, model, or reference..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        {/* Brand Filter */}
        <select
          value={selectedBrand}
          onChange={(e) => {
            setSelectedBrand(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Brands</option>

          {brands.map((brand) => (
            <option key={brand} value={brand}>
              {brand}
            </option>
          ))}
        </select>

        {/* Budget Filter */}
        <select
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All budgets</option>
          <option value="3000">Under $3,000</option>
          <option value="5000">Under $5,000</option>
          <option value="7500">Under $7,500</option>
          <option value="10000">Under $10,000</option>
          <option value="15000">Under $15,000</option>
        </select>

        {/* Clear Filters */}
        <button
          type="button"
          onClick={() => {
            setSearch("");
            setSelectedBrand("");
            setMaxPrice("");
            setPage(1);
          }}
        >
          Clear Filters
        </button>
      </section>

      {loading && <p>Loading watches...</p>}
      {error && <p>Error: {error}</p>}

      {!loading && !error && (
        <>
          <p>
            Showing {watches.length} of{" "}
            {pagination.total} matching watches
          </p>

          {watches.length === 0 && (
            <p>No watches match your filters.</p>
          )}

          <div className="watch-grid">
            {watches.map((watch) => (
              <article
                className="watch-card"
                key={watch._id}
              >
                <h3>
                  {watch.brand} {watch.model}
                </h3>

                <p>Reference: {watch.reference}</p>

                <p>
                  Estimated Price:{" "}
                  {watch.priceMedian != null
                    ? `$${watch.priceMedian.toLocaleString()}`
                    : "N/A"}
                </p>

                <p>
                  Movement:{" "}
                  {watch.movements?.join(", ") || "N/A"}
                </p>

                <p>
                  Material:{" "}
                  {watch.caseMaterials?.join(", ") || "N/A"}
                </p>
              </article>
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination-controls">
              <button
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>

              <span>
                Page {page} of {pagination.totalPages}
              </span>

              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default App;