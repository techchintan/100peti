import "server-only";

import {createCipheriv, createDecipheriv, randomBytes} from "node:crypto";

/**
 * Sanity serves uploaded files from public URLs. Invoices are encrypted before upload, each with
 * its own AES-256-GCM key, and the key is kept on the gold entry, which needs a token to read.
 */

const IV_BYTES = 12;
const TAG_BYTES = 16;

export function encryptFile(plain: Buffer) {
  const key = randomBytes(32);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(plain), cipher.final()]);
  return {data: Buffer.concat([iv, cipher.getAuthTag(), body]), key: key.toString("base64")};
}

export function decryptFile(data: Buffer, key: string) {
  const iv = data.subarray(0, IV_BYTES);
  const tag = data.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const decipher = createDecipheriv("aes-256-gcm", Buffer.from(key, "base64"), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data.subarray(IV_BYTES + TAG_BYTES)), decipher.final()]);
}

/** Goes by the file's own bytes, not the name or type the browser reports. */
export function detectInvoiceType(data: Buffer): string | null {
  if (data.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) return "image/jpeg";
  if (data.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) return "image/png";
  if (
    data.subarray(0, 4).toString("latin1") === "RIFF" &&
    data.subarray(8, 12).toString("latin1") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}
