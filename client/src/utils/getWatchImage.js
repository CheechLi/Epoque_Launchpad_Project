const images = import.meta.glob("../assets/images/watches/**/*.webp", {
  eager: true,
  query: "?url",
  import: "default",
});

function normalize(value) {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

export default function getWatchImage(watch) {
  if (!watch) return null;

  const brand = normalize(watch.brand);
  const reference = normalize(watch.reference);
  const folder = `../assets/images/watches/${brand}`;

  const collisionImage = watch._id
    ? images[`${folder}/collisions/${watch._id}/${reference}.webp`]
    : undefined;

  return (
    collisionImage ||
    images[`${folder}/${reference}.webp`] ||
    watch.imageUrl ||
    null
  );
}
