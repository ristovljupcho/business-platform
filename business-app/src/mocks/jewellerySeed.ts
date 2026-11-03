import { seedData as apiSeed, type MockData } from "./seedData";

// Storefront-only demo content; API-generated fixtures remain reproducible.
export const jewellerySeed: MockData = structuredClone(apiSeed);
const products = [
  {
    name: "Olive & stone bracelet",
    slug: "mock-olive-bracelet",
    categoryId: 1,
    description:
      "A sample handmade beaded bracelet in soft olive and sandy tones. Choose your preferred length and colour.",
  },
  {
    name: "Pearl bracelet",
    slug: "mock-pearl-bracelet",
    categoryId: 1,
    description:
      "An understated sample bracelet with softly irregular pearl-inspired beads and warm golden details.",
  },
  {
    name: "Golden pebble necklace",
    slug: "mock-pebble-necklace",
    categoryId: 2,
    description:
      "A sample fine chain necklace with a small organic pendant, inspired by stones shaped by water.",
  },
  {
    name: "Clay drop earrings",
    slug: "mock-clay-earrings",
    categoryId: 3,
    description:
      "A sample pair of simple clay-inspired earrings in a warm earthy tone.",
  },
  {
    name: "Earth bead bracelet",
    slug: "mock-earth-bracelet",
    categoryId: 1,
    description: "A draft bracelet concept, not available to order.",
  },
];
const categories = ["Bracelets", "Necklaces", "Earrings"];
jewellerySeed.categories.forEach((category, i) => {
  category.name = categories[i];
  category.slug = "mock-" + categories[i].toLowerCase();
});
jewellerySeed.products.forEach((product, i) =>
  Object.assign(product, products[i]),
);
const options = [
  ["16 cm", "Olive"],
  ["18 cm", "Sand"],
  ["20 cm", "Clay"],
  ["16 cm", "Ivory"],
  ["18 cm", "Ivory"],
  ["40 cm", "Gold tone"],
  ["45 cm", "Gold tone"],
  ["One size", "Terracotta"],
  ["18 cm", "Earth"],
];
jewellerySeed.productVariants.forEach((variant, i) => {
  [variant.size, variant.color] = options[i];
  variant.sku = "DEMO-JEWELLERY-" + variant.id;
});
jewellerySeed.productImages.forEach((image) => {
  const product = jewellerySeed.products.find(
    (product) => product.id === image.productId,
  )!;
  image.url =
    "https://placehold.co/800x1000?text=" + encodeURIComponent(product.name);
  image.altText = product.name;
});
jewellerySeed.shopOrders.forEach((order) =>
  order.items.forEach((item) => {
    const variant = jewellerySeed.productVariants.find(
      (variant) => variant.id === item.variantId,
    )!;
    const product = jewellerySeed.products.find(
      (product) => product.id === variant.productId,
    )!;
    item.productName = product.name;
    item.variantDescription = variant.size + " / " + variant.color;
    item.sku = variant.sku;
  }),
);
