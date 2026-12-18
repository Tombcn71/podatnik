import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { ensureUser } from "@/lib/auth";
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES } from "@/lib/upload";

/** Geeft alleen ingelogde gebruikers een kortlevende uploadsleutel, alleen voor hun eigen map in de privé opslag. */
export async function POST(request: Request) {
  const body = (await request.json()) as HandleUploadBody;
  const user = await ensureUser();
  if (!user) return NextResponse.json({ error: "auth" }, { status: 401 });

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(`jaaropgaven/${user.id}/`)) throw new Error("Ongeldig pad");
        return { allowedContentTypes: UPLOAD_TYPES, maximumSizeInBytes: UPLOAD_MAX_BYTES, addRandomSuffix: true };
      },
      onUploadCompleted: async () => {
        // Registratie gebeurt bij het opslaan van het dossier (server action), niet hier.
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Upload mislukt" }, { status: 400 });
  }
}
