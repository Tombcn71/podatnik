import { get } from "@vercel/blob";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { ensureUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { auditLog, regelingen } from "@/lib/db/schema";

/** Pagina van de brief bij een betalingsregeling: alleen voor kantoor, nooit een openbare link. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await params;
  const user = await ensureUser("boekhouder");
  if (!user || user.role !== "boekhouder") return new NextResponse("Niet gevonden", { status: 404 });
  if (!/^[0-9a-f-]{36}$/i.test(id) || !/^\d{1,2}$/.test(n)) return new NextResponse("Niet gevonden", { status: 404 });
  const [r] = await db.select({ paginas: regelingen.paginas }).from(regelingen).where(eq(regelingen.id, id));
  const page = ((r?.paginas ?? []) as { pathname: string; name: string }[])[Number(n)];
  if (!page) return new NextResponse("Niet gevonden", { status: 404 });
  const blob = await get(page.pathname, { access: "private" });
  if (!blob || blob.statusCode !== 200) return new NextResponse("Niet gevonden", { status: 404 });
  await db.insert(auditLog).values({ userId: user.id, action: "regeling.bestand", meta: { id, n } });
  return new NextResponse(blob.stream, { headers: { "Content-Type": blob.blob.contentType, "Content-Disposition": `inline; filename="${page.name.replace(/"/g, "")}"`, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
