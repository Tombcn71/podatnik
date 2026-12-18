export const UPLOAD_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/heic"];
export const UPLOAD_MAX_BYTES = 15 * 1024 * 1024;

/** Bestandsnaam veilig maken voor in een pad. */
export const safeName = (name: string) => name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80) || "bestand";

export type UploadedFile = { pathname: string; name: string; size: number; type: string };
