/** The server only takes JPEG under 450 KB, so pictures are shrunk here first (the Android app does the same). */
export async function toJpeg(file: File, maxSide = 1280, maxBytes = 440_000): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  let q = 0.85, blob: Blob | null = null;
  for (let i = 0; i < 6; i++) {
    blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", q));
    if (blob && blob.size <= maxBytes) return blob;
    q -= 0.12;
    if (i === 3) { c.width = Math.round(c.width * .75); c.height = Math.round(c.height * .75); c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height); }
  }
  if (!blob) throw new Error("That picture couldn't be read");
  return blob;
}
