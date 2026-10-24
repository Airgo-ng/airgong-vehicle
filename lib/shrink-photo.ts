import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

/**
 * A phone photo as a smaller JPEG data URL: its longest side at most `maxSide` pixels, still sharp
 * enough to read an ID card or a number plate. Photos straight from a phone camera are often
 * 3–8 MB; several of those in one sign-up are too much for a mobile connection, and the upload fails
 * with "Unable to reach Airgo". Throws if the photo cannot be read (the caller then uses the original).
 */
export async function shrinkPhoto(uri: string, maxSide = 1600, quality = 0.7): Promise<string> {
  const original = await ImageManipulator.manipulate(uri).renderAsync();
  const scale = Math.min(1, maxSide / Math.max(original.width, original.height));
  const image = scale < 1
    ? await ImageManipulator.manipulate(uri)
      .resize(original.width >= original.height
        ? { width: Math.round(original.width * scale) }
        : { height: Math.round(original.height * scale) })
      .renderAsync()
    : original;
  const saved = await image.saveAsync({ compress: quality, format: SaveFormat.JPEG, base64: true });
  const base64 = saved.base64?.replace(/\s+/g, "");
  if (!base64) throw new Error("The photo could not be read.");
  return `data:image/jpeg;base64,${base64}`;
}
