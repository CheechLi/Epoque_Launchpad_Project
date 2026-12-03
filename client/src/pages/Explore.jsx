import getWatchImage from "../utils/getWatchImage";
import { Link, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import "../App.css";

const API_URL = "http://localhost:5001/api/watches";

function Explore() {
  const location = useLocation();
  const handledNavigation = useRef(null);

  const [brands, setBrands] = useState([]);
  const [selectedBrand, setSelectedBrand] = useState("");

  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState("");
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState("");

  const [watches, setWatches] = useState([]);
  const [search, setSearch] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sort, setSort] = useState("default");

  const [movements, setMovements] = useState([]);
  const [selectedMovement, setSelectedMovement] = useState("");
  const [movementsLoading, setMovementsLoading] = useState(true);
  const [movementsError, setMovementsError] = useState("");

  const [caseMaterials, setCaseMaterials] = useState([]);
  const [selectedCaseMaterial, setSelectedCaseMaterial] = useState("");
  const [caseMaterialsLoading, setCaseMaterialsLoading] = useState(true);
  const [caseMaterialsError, setCaseMaterialsError] = useState("");

  const [braceletMaterials, setBraceletMaterials] = useState([]);
  const [selectedBraceletMaterial, setSelectedBraceletMaterial] = useState("");
  const [braceletMaterialsLoading, setBraceletMaterialsLoading] =
    useState(true);
  const [braceletMaterialsError, setBraceletMaterialsError] = useState("");

  const [page, setPage] = useState(1);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Clear filters
  function clearFilters() {
    setSearch("");
    setSelectedBrand("");
    setSelectedModel("");
    setSelectedMovement("");
    setSelectedCaseMaterial("");
    setSelectedBraceletMaterial("");
    setMaxPrice("");
    setSort("default");
    setPage(1);
  }

  // Apply filters from homepage navigation
  useEffect(() => {
    if (location.pathname !== "/explore") {
      return;
    }

    if (handledNavigation.current === location.key) {
      return;
    }

    const params = new URLSearchParams(location.search);
    const requestedBrand = params.get("brand")?.trim() || "";
    const shouldReset = location.state?.resetFilters === true;

    if (!requestedBrand && !shouldReset) {
      handledNavigation.current = location.key;
      return;
    }

    if (requestedBrand && brands.length === 0) {
      return;
    }

    const matchedBrand = brands.find(
      (brand) => brand.toLowerCase() === requestedBrand.toLowerCase(),
    );

    handledNavigation.current = location.key;

    setSearch("");
    setSelectedBrand(matchedBrand || "");
    setSelectedModel("");
    setSelectedMovement("");
    setSelectedCaseMaterial("");
    setSelectedBraceletMaterial("");
    setMaxPrice("");
    setSort("default");
    setPage(1);
  }, [
    location.pathname,
    location.search,
    location.state,
    location.key,
    brands,
  ]);

  // Fetch available brands
  useEffect(() => {
    const controller = new AbortController();

    async function fetchBrands() {
      try {
        const response = await fetch(`${API_URL}/meta/brands`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch brands");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setBrands(data);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Failed to fetch brands:", error);
        }
      }
    }

    fetchBrands();

    return () => controller.abort();
  }, []);

  // Fetch available movements
  useEffect(() => {
    const controller = new AbortController();

    async function fetchMovements() {
      setMovementsLoading(true);
      setMovementsError("");

      try {
        const response = await fetch(`${API_URL}/meta/movements`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch movements");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setMovements(data);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Failed to fetch movements:", error);
          setMovementsError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setMovementsLoading(false);
        }
      }
    }

    fetchMovements();

    return () => controller.abort();
  }, []);

  // Fetch available case materials
  useEffect(() => {
    const controller = new AbortController();

    async function fetchCaseMaterials() {
      setCaseMaterialsLoading(true);
      setCaseMaterialsError("");

      try {
        const response = await fetch(`${API_URL}/meta/case-materials`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch case materials");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setCaseMaterials(data);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Failed to fetch case materials:", error);
          setCaseMaterialsError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setCaseMaterialsLoading(false);
        }
      }
    }

    fetchCaseMaterials();

    return () => controller.abort();
  }, []);

  // Fetch available bracelet materials
  useEffect(() => {
    const controller = new AbortController();

    async function fetchBraceletMaterials() {
      setBraceletMaterialsLoading(true);
      setBraceletMaterialsError("");

      try {
        const response = await fetch(`${API_URL}/meta/bracelet-materials`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch bracelet materials");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setBraceletMaterials(data);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Failed to fetch bracelet materials:", error);
          setBraceletMaterialsError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setBraceletMaterialsLoading(false);
        }
      }
    }

    fetchBraceletMaterials();

    return () => controller.abort();
  }, []);

  // Fetch models whenever the brand changes
  useEffect(() => {
    const controller = new AbortController();

    setModels([]);
    setModelsError("");

    if (!selectedBrand) {
      setModelsLoading(false);
      return () => controller.abort();
    }

    async function fetchModels() {
      setModelsLoading(true);

      try {
        const params = new URLSearchParams({
          brand: selectedBrand,
        });

        const response = await fetch(
          `${API_URL}/meta/models?${params.toString()}`,
          { signal: controller.signal },
        );

        if (!response.ok) {
          throw new Error("Failed to fetch models");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setModels(data);
        }
      } catch (error) {
        if (error.name !== "AbortError") {
          console.error("Failed to fetch models:", error);
          setModelsError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setModelsLoading(false);
        }
      }
    }

    fetchModels();

    return () => controller.abort();
  }, [selectedBrand]);

  // Fetch watches whenever filters or pagination change
  useEffect(() => {
    const controller = new AbortController();

    async function fetchWatches() {
      setLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: "20",
          sort: sort,
        });

        if (search.trim()) {
          params.set("search", search.trim());
        }

        if (selectedBrand) {
          params.set("brand", selectedBrand);
        }

        if (selectedModel) {
          params.set("model", selectedModel);
        }

        if (selectedMovement) {
          params.set("movement", selectedMovement);
        }

        if (selectedCaseMaterial) {
          params.set("caseMaterial", selectedCaseMaterial);
        }

        if (selectedBraceletMaterial) {
          params.set("braceletMaterial", selectedBraceletMaterial);
        }

        if (maxPrice) {
          params.set("maxPrice", maxPrice);
        }

        const response = await fetch(`${API_URL}?${params.toString()}`, {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Failed to fetch watches");
        }

        const data = await response.json();

        if (!controller.signal.aborted) {
          setWatches(data.watches);
          setPagination(data.pagination);
        }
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
  }, [
    search,
    selectedBrand,
    selectedModel,
    selectedMovement,
    selectedCaseMaterial,
    selectedBraceletMaterial,
    maxPrice,
    sort,
    page,
  ]);

  return (
    <main className="container explore-page">
      {/* Page heading */}
      <section className="explore-header">
        <div className="explore-header-content">
          <span className="home-section-eyebrow">The Collection</span>

          <h1>Discover exceptional timepieces.</h1>

          <p>
            Explore our curated collection of watches. Refine your search by
            brand, movement, materials, and budget.
          </p>
        </div>

        <Link to="/recommend" className="home-outline-cta">
          Find Your Match
          <span aria-hidden="true">→</span>
        </Link>
      </section>

      {/* Filter heading */}
      <div className="explore-filter-heading">
        <div>
          <h2>Refine your search</h2>

          <p>Find a timepiece that suits your preferences.</p>
        </div>

        <button
          type="button"
          className="explore-reset-button"
          onClick={clearFilters}
        >
          Clear all filters
        </button>
      </div>

      {/* Filters */}
      <section className="filters" aria-label="Watch filters">
        <input
          type="text"
          aria-label="Search watches"
          placeholder="Search brand, model, or reference..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />

        <select
          value={selectedBrand}
          aria-label="Filter by brand"
          onChange={(e) => {
            setSelectedBrand(e.target.value);
            setSelectedModel("");
            setModels([]);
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

        <select
          value={selectedModel}
          aria-label="Filter by model"
          disabled={!selectedBrand || modelsLoading || Boolean(modelsError)}
          onChange={(e) => {
            setSelectedModel(e.target.value);
            setPage(1);
          }}
        >
          <option value="">
            {!selectedBrand
              ? "Select a brand first"
              : modelsLoading
                ? "Loading models..."
                : modelsError
                  ? "Unable to load models"
                  : "All Models"}
          </option>

          {models.map((model) => (
            <option key={model} value={model}>
              {model}
            </option>
          ))}
        </select>

        <select
          value={selectedMovement}
          aria-label="Filter by movement"
          disabled={movementsLoading || Boolean(movementsError)}
          onChange={(e) => {
            setSelectedMovement(e.target.value);
            setPage(1);
          }}
        >
          <option value="">
            {movementsLoading
              ? "Loading movements..."
              : movementsError
                ? "Unable to load movements"
                : "All Movements"}
          </option>

          {movements.map((movement) => (
            <option key={movement} value={movement}>
              {movement}
            </option>
          ))}
        </select>

        <select
          value={selectedCaseMaterial}
          aria-label="Filter by case material"
          disabled={caseMaterialsLoading || Boolean(caseMaterialsError)}
          onChange={(e) => {
            setSelectedCaseMaterial(e.target.value);
            setPage(1);
          }}
        >
          <option value="">
            {caseMaterialsLoading
              ? "Loading case materials..."
              : caseMaterialsError
                ? "Unable to load case materials"
                : "All Case Materials"}
          </option>

          {caseMaterials.map((material) => (
            <option key={material} value={material}>
              {material}
            </option>
          ))}
        </select>

        <select
          value={selectedBraceletMaterial}
          aria-label="Filter by bracelet material"
          disabled={braceletMaterialsLoading || Boolean(braceletMaterialsError)}
          onChange={(e) => {
            setSelectedBraceletMaterial(e.target.value);
            setPage(1);
          }}
        >
          <option value="">
            {braceletMaterialsLoading
              ? "Loading bracelet materials..."
              : braceletMaterialsError
                ? "Unable to load bracelet materials"
                : "All Bracelet Materials"}
          </option>

          {braceletMaterials.map((material) => (
            <option key={material} value={material}>
              {material}
            </option>
          ))}
        </select>

        <select
          value={maxPrice}
          aria-label="Filter by maximum budget"
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Budgets</option>
          <option value="3000">Under $3,000</option>
          <option value="5000">Under $5,000</option>
          <option value="7500">Under $7,500</option>
          <option value="10000">Under $10,000</option>
          <option value="15000">Under $15,000</option>
        </select>

        <select
          value={sort}
          aria-label="Sort watches"
          onChange={(e) => {
            setSort(e.target.value);
            setPage(1);
          }}
        >
          <option value="default">Default Sorting</option>
          <option value="price_asc">Price: Low to High</option>
          <option value="price_desc">Price: High to Low</option>
        </select>
      </section>

      {/* Loading and error states */}
      {braceletMaterialsError && (
        <p>Error loading bracelet materials: {braceletMaterialsError}</p>
      )}

      {caseMaterialsError && (
        <p>Error loading case materials: {caseMaterialsError}</p>
      )}

      {movementsError && <p>Error loading movements: {movementsError}</p>}

      {modelsError && <p>Error loading models: {modelsError}</p>}

      {loading && <p role="status">Loading watches...</p>}

      {error && <p role="alert">Error: {error}</p>}

      {/* Watch collection */}
      {!loading && !error && (
        <>
          <p className="explore-results-count" role="status">
            Showing {watches.length} of {pagination.total.toLocaleString()}{" "}
            matching watches
          </p>

          {watches.length === 0 && <p>No watches match your filters.</p>}

          <div className="watch-grid">
            {watches.map((watch) => (
              <article className="watch-card" key={watch._id}>
                <div className="explore-watch-visual">
                  {getWatchImage(watch) ? (
                    <img
                      src={getWatchImage(watch)}
                      alt={`${watch.brand} ${watch.model}`}
                      loading="lazy"
                    />
                  ) : (
                    <span>Image unavailable</span>
                  )}
                </div>

                <span className="home-section-eyebrow">{watch.brand}</span>

                <h3>{watch.model}</h3>

                <p>Reference: {watch.reference}</p>

                <span className="watch-price-label">
                  Historical median price
                </span>

                <p className="watch-price">
                  {watch.priceMedian != null
                    ? `$${watch.priceMedian.toLocaleString()}`
                    : "N/A"}
                </p>

                <p>Movement: {watch.movements?.join(", ") || "N/A"}</p>

                <p>Case Material: {watch.caseMaterials?.join(", ") || "N/A"}</p>

                <p>
                  Bracelet Material:{" "}
                  {watch.braceletMaterials?.join(", ") || "N/A"}
                </p>

                <Link
                  to={`/watches/${watch._id}`}
                  className="watch-detail-link"
                >
                  View Details
                  <span aria-hidden="true"> →</span>
                </Link>
              </article>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                type="button"
                disabled={page === 1}
                onClick={() => setPage(page - 1)}
              >
                Previous
              </button>

              <span>
                Page {page} of {pagination.totalPages}
              </span>

              <button
                type="button"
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

export default Explore;
