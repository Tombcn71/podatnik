import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { AUTH_OFF } from "@/lib/auth-off";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";

export type Role = "klant" | "boekhouder";

/** Ingelogde gebruiker uit Clerk; wordt bij het eerste gebruik in de database gezet. De rol komt uit Clerk (publicMetadata.role). */
export async function ensureUser(as: Role = "klant") {
  if (AUTH_OFF) {
    const id = as === "boekhouder" ? "gast-kantoor" : "gast-klant";
    await db.insert(users).values({ id, role: as, email: null }).onConflictDoNothing();
    const [row] = await db.select().from(users).where(eq(users.id, id));
    return row;
  }
  const { userId } = await auth();
  if (!userId) return null;
  const user = await currentUser();
  const role: Role = user?.publicMetadata?.role === "boekhouder" ? "boekhouder" : "klant";
  const email = user?.primaryEmailAddress?.emailAddress ?? null;
  await db.insert(users).values({ id: userId, role, email }).onConflictDoUpdate({ target: users.id, set: { role, email } });
  const [row] = await db.select().from(users).where(eq(users.id, userId));
  return row;
}
