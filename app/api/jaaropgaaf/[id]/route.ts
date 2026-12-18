import { get } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { ensureUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { auditLog, dossiers, jaaropgaven } from "@/lib/db/schema";

/** Opent een jaaropgaaf uit de privé opslag. Alleen de eigenaar of een boekhouder; nooit via een openbare link. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await ensureUser("boekhouder");
  if (!user) return new NextResponse("Niet ingelogd", { status: 401 });
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse("Niet gevonden", { status: 404 });

  const [row] = await db
    .select({ fileKey: jaaropgaven.fileKey, naam: jaaropgaven.bestandsnaam, owner: dossiers.userId, dossierId: dossiers.id })
    .from(jaaropgaven)
    .innerJoin(dossiers, eq(dossiers.id, jaaropgaven.dossierId))
    .where(eq(jaaropgaven.id, id));
  if (!row?.fileKey || (row.owner !== user.id && user.role !== "boekhouder")) return new NextResponse("Niet gevonden", { status: 404 });

  const blob = await get(row.fileKey, { access: "private" });
  if (!blob || blob.statusCode !== 200) return new NextResponse("Niet gevonden", { status: 404 });

  await db.insert(auditLog).values({ userId: user.id, action: "jaaropgaaf.view", dossierId: row.dossierId, meta: { id } });
  return new NextResponse(blob.stream, {
    headers: {
      "Content-Type": blob.blob.contentType,
      "Content-Disposition": `inline; filename="${(row.naam ?? "jaaropgaaf").replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
