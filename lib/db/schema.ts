import { integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

/** Gebruikers: het id is het Clerk-gebruikers-id. Rol: "klant" of "boekhouder". */
export const users = pgTable("users", {
  id: text("id").primaryKey(),
  role: text("role").notNull().default("klant"),
  email: text("email"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Eén aangifte per klant per jaar. Het BSN staat versleuteld; bsn_hash dient alleen om op te zoeken. */
export const dossiers = pgTable(
  "dossiers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id").notNull().references(() => users.id),
    jaar: integer("jaar").notNull(),
    status: text("status").notNull().default("upload"), // upload | controle | klaar | ingediend | uitbetaald
    approvedBy: text("approved_by"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    bsnEncrypted: text("bsn_encrypted"),
    bsnHash: text("bsn_hash"),
    voorletters: text("voorletters"),
    achternaam: text("achternaam"),
    geboortedatum: text("geboortedatum"),
    straat: text("straat"),
    huisnummer: text("huisnummer"),
    postcode: text("postcode"),
    plaats: text("plaats"),
    teruggave: integer("teruggave").notNull().default(0),
    handmatig: text("handmatig").notNull().default(""),
    /** Antwoorden uit de aangifte-wizard (woonsituatie, inkomen, partner enzovoort). */
    intake: jsonb("intake"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("dossiers_user_jaar").on(t.userId, t.jaar), uniqueIndex("dossiers_bsn_jaar").on(t.bsnHash, t.jaar)],
);

export const jaaropgaven = pgTable("jaaropgaven", {
  id: uuid("id").primaryKey().defaultRandom(),
  dossierId: uuid("dossier_id").notNull().references(() => dossiers.id, { onDelete: "cascade" }),
  /** Leeg zolang het bestand nog niet is uitgelezen. */
  werkgever: text("werkgever"),
  loon: integer("loon"),
  loonheffing: integer("loonheffing"),
  periode: text("periode"),
  bestandsnaam: text("bestandsnaam"),
  contentType: text("content_type"),
  grootte: integer("grootte"),
  /** Verwijzing naar het bestand in de privé opslag (nooit een openbare link). */
  fileKey: text("file_key"),
  /** Door Claude uitgelezen velden (versleuteld, bevat o.a. het BSN), later aangepast door de boekhouder. */
  uitgelezenEnc: text("uitgelezen_enc"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const kinderen = pgTable("kinderen", {
  id: uuid("id").primaryKey().defaultRandom(),
  dossierId: uuid("dossier_id").notNull().references(() => dossiers.id, { onDelete: "cascade" }),
  naam: text("naam").notNull(),
  geboortedatum: text("geboortedatum"),
});

/** Persoonlijke sleutels voor de Chrome-extensie. Alleen de hash staat hier; intrekken = revoked_at zetten. */
export const extensionKeys = pgTable("extension_keys", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id),
  name: text("name").notNull(),
  keyHash: text("key_hash").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  revokedAt: timestamp("revoked_at", { withTimezone: true }),
});

/** Wie heeft wat bekeken of gewijzigd. */
export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id"),
  action: text("action").notNull(),
  dossierId: uuid("dossier_id"),
  meta: jsonb("meta"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Verzoeken om een betalingsregeling (nog niets verstuurd naar een instantie). */
export const regelingen = pgTable("regelingen", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id),
  soort: text("soort").notNull(),
  bedrag: integer("bedrag").notNull(),
  termijnen: integer("termijnen").notNull(),
  referentie: text("referentie"),
  /** Uitgelezen gegevens van de aanslag, de berekende termijnen en de opgestelde brief (zoals in Taskovsky). */
  aanslag: jsonb("aanslag"),
  eersteTermijn: text("eerste_termijn"),
  brief: text("brief"),
  waarschuwingen: jsonb("waarschuwingen"),
  /** Alle pagina's van de brief: [{ pathname, name, type }] (de eerste staat ook in fileKey). */
  paginas: jsonb("paginas"),
  fileKey: text("file_key"),
  bestandsnaam: text("bestandsnaam"),
  contentType: text("content_type"),
  /** Brief goedgekeurd door (gebruikers-id) en wanneer; daarna is de tekst vergrendeld. */
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  status: text("status").notNull().default("concept"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Koppelingen per kantoor (Exact, Taskovsky). De configuratie staat versleuteld opgeslagen. */
export const integrations = pgTable("integrations", {
  key: text("key").primaryKey(), // "exact" | "taskovsky"
  configEncrypted: text("config_encrypted").notNull(),
  updatedBy: text("updated_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Alle zaken uit het loket (toeslagen, UWV, SVB, gemeente, bezwaar, uitstel, ...).
 * Eén motor: velden uit de documenten, eventueel een brief, toestemming van de klant en goedkeuring door kantoor.
 * Aangifte (dossiers) en de betalingsregeling van de Belastingdienst (regelingen) hebben eigen tabellen.
 */
export const zaken = pgTable("zaken", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: text("user_id").notNull().references(() => users.id),
  soort: text("soort").notNull(), // bijv. "toeslagen.bezwaar", zie lib/zaken.ts
  /** Uitgelezen en gecontroleerde velden (versleuteld: kan BSN bevatten). */
  veldenEnc: text("velden_enc"),
  onzeker: jsonb("onzeker"),
  brief: text("brief"),
  waarschuwingen: jsonb("waarschuwingen"),
  paginas: jsonb("paginas"),
  /** Toestemming van de klant: naam, datum en waarvoor. */
  toestemming: jsonb("toestemming"),
  approvedBy: text("approved_by"),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  status: text("status").notNull().default("controle"), // controle | klaar | ingediend
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});
