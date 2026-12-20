import {MAX_INVOICE_BYTES} from "@/lib/finance/invoice-limits";

const SHRINK_ABOVE_BYTES = 1.5 * 1024 * 1024;
const LONGEST_SIDE = 2400;

/** Phone photos are often over 5 MB. Shrinks big ones in the browser, still sharp enough to read. */
async function shrinkImage(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);

  const context = canvas.getContext("2d");
  if (!context) return file;
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.85),
  );
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", {type: "image/jpeg"});
}

export async function prepareInvoice(
  file: File,
): Promise<{ok: true; file: File} | {ok: false; error: string}> {
  const isImage = ["image/jpeg", "image/png", "image/webp"].includes(file.type);
  if (!isImage && file.type !== "application/pdf") {
    return {ok: false, error: `${file.name}: use a PDF, JPG, PNG or WebP file`};
  }

  let ready = file;
  if (isImage && file.size > SHRINK_ABOVE_BYTES) {
    try {
      ready = await shrinkImage(file);
    } catch {
      return {ok: false, error: `${file.name}: this image couldn't be read`};
    }
  }

  if (ready.size > MAX_INVOICE_BYTES) {
    return {ok: false, error: `${file.name}: over 4 MB, so save a smaller copy and try again`};
  }
  return {ok: true, file: ready};
}
