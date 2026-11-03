import { mkdir, writeFile } from "node:fs/promises";

// Sample Unsplash photography used only for the existing mock-* catalog slugs.
const images = {
  studio: "photo-1441986300917-64674bd600d8",
  shirt: "photo-1521572163474-6864f9cf17ab",
  hoodie: "photo-1556821840-3a63f95609a7",
  shoes: "photo-1542291026-7eec264c27ff",
  cap: "photo-1588850561407-ed78c282e89b",
};
const directory = new URL("../public/images/", import.meta.url);
await mkdir(directory, { recursive: true });
await Promise.all(
  Object.entries(images).map(async ([name, photo]) => {
    const url = `https://images.unsplash.com/${photo}?w=${name === "studio" ? 1200 : 720}&q=85&fit=crop&fm=webp`;
    const response = await fetch(url);
    if (
      !response.ok ||
      !response.headers.get("content-type")?.startsWith("image/")
    )
      throw new Error(`Unable to download ${name}: ${response.status}`);
    await writeFile(
      new URL(`${name}.webp`, directory),
      Buffer.from(await response.arrayBuffer()),
    );
    console.log(`Saved ${name}.webp`);
  }),
);
