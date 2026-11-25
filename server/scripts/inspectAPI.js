const BASE_URL =
  "https://spacecitytimepiece.com/api/v1/watches";

async function main() {
  const response = await fetch(`${BASE_URL}/omega.json`);

  if (!response.ok) {
    throw new Error(`HTTP error: ${response.status}`);
  }

  const data = await response.json();

  console.log("\nTop-level API fields:");
  console.log(Object.keys(data));

  const model = data.models?.find(
    model => model.refs?.length > 0
  );

  if (!model) {
    throw new Error("No models with references found");
  }

  console.log("\nModel-level fields:");
  console.log(Object.keys(model));

  console.log("\nModel name:");
  console.log(model.name);

  console.log("\nReference-level fields:");
  console.log(Object.keys(model.refs[0]));

  console.log("\nFirst three raw watch references:");

  console.dir(model.refs.slice(0, 3), {
    depth: null,
    colors: true,
  });
}

main().catch(console.error);