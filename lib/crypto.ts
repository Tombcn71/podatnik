import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";

function key(name: "DATA_ENCRYPTION_KEY" | "BSN_HASH_KEY") {
  const raw = process.env[name];
  if (!raw) throw new Error(`${name} ontbreekt`);
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) throw new Error(`${name} moet 32 bytes (base64) zijn`);
  return buf;
}

/** Versleutelt tekst (AES-256-GCM). Uitvoer: iv.tag.data, allemaal base64. */
export function encrypt(plain: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key("DATA_ENCRYPTION_KEY"), iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64")).join(".");
}

export function decrypt(payload: string) {
  const [iv, tag, data] = payload.split(".").map((p) => Buffer.from(p, "base64"));
  const decipher = createDecipheriv("aes-256-gcm", key("DATA_ENCRYPTION_KEY"), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
}

/** Vingerafdruk van een BSN om klanten te kunnen vinden zonder het BSN leesbaar op te slaan. */
export function hashBsn(bsn: string) {
  return createHmac("sha256", key("BSN_HASH_KEY")).update(bsn.replace(/\D/g, "")).digest("hex");
}

/** Vingerafdruk van een extensie-sleutel (de sleutel zelf wordt nooit bewaard). */
export function hashApiKey(apiKey: string) {
  return createHash("sha256").update(apiKey).digest("hex");
}
