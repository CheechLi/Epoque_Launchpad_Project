import { Link } from "react-router-dom";
import omegaImage from "../../assets/images/brands/omega.webp";
import rolexImage from "../../assets/images/brands/rolex.webp";
import cartierImage from "../../assets/images/brands/cartier.webp";

const featuredBrands = [
  {
    name: "Omega",
    description: "Precision and innovation.",
    image: omegaImage,
    imageAlt: "Omega Speedmaster Professional Moonwatch",
  },
  {
    name: "Rolex",
    description: "Enduring excellence.",
    image: rolexImage,
    imageAlt: "Rolex Datejust",
  },
  {
    name: "Cartier",
    description: "Timeless sophistication.",
    image: cartierImage,
    imageAlt: "Santos de Cartier",
  },
];

function FeaturedBrands() {
  return (
    <section
      className="featured-brands"
      aria-labelledby="featured-brands-heading"
    >
      <div className="featured-brands-container">
        <div className="home-section-heading">
          <span className="home-section-eyebrow">The Collection</span>

          <h2 id="featured-brands-heading">Explore iconic brands.</h2>

          <p>
            Discover exceptional timepieces from some of the world's most
            celebrated watchmakers.
          </p>
        </div>

        <div className="featured-brands-grid">
          {featuredBrands.map((brand) => (
            <Link
              key={brand.name}
              to={`/explore?brand=${encodeURIComponent(brand.name)}`}
              state={{ resetFilters: true }}
              className="featured-brand-card"
              aria-label={`Explore ${brand.name} watches`}
            >
              <div className="featured-brand-visual">
                <img
                  src={brand.image}
                  alt={brand.imageAlt}
                  className="featured-brand-image"
                  width={800}
                  height={1000}
                  loading="lazy"
                  decoding="async"
                />
              </div>

              <div className="featured-brand-content">
                <h3>{brand.name}</h3>

                <p>{brand.description}</p>

                <span className="featured-brand-link">
                  Explore {brand.name}
                  <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          ))}
        </div>

        <div className="featured-brands-actions">
          <Link
            to="/explore"
            state={{ resetFilters: true }}
            className="home-outline-cta"
          >
            Explore All Brands
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

export default FeaturedBrands;
