const steps = [
  {
    number: "01",
    title: "Define your preferences.",
    description:
      "Tell us what matters to you, from your favorite brands to your ideal price range.",
  },
  {
    number: "02",
    title: "Discover your matches.",
    description:
      "Our recommendation engine ranks timepieces based on how closely they match your preferences.",
  },
  {
    number: "03",
    title: "Find your timepiece.",
    description:
      "Explore specifications, historical pricing, and transparent match explanations.",
  },
];

function HowItWorks() {
  return (
    <section className="how-it-works">
      <div className="how-it-works-container">
        <div className="home-section-heading">
          <span className="home-section-eyebrow">The experience</span>

          <h2>Discovery, simplified.</h2>

          <p>
            Three simple steps to finding a timepiece that feels uniquely yours.
          </p>
        </div>

        <div className="how-it-works-grid">
          {steps.map((step) => (
            <article key={step.number} className="how-it-works-card">
              <span className="how-it-works-number">{step.number}</span>

              <h3>{step.title}</h3>
              <p>{step.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default HowItWorks;
