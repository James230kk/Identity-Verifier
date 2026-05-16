import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";
import { sessionsTable } from "./sessions";
import { questionsTable } from "./questions";

export const scansTable = pgTable("scans", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id")
    .notNull()
    .references(() => sessionsTable.id),
  scanType: text("scan_type").notNull().$type<"fingerprint" | "eye" | "mouth">(),
  verdict: text("verdict").notNull().$type<"truth" | "lie">(),
  confidencePercent: integer("confidence_percent").notNull(),
  questionId: integer("question_id")
    .notNull()
    .references(() => questionsTable.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Scan = typeof scansTable.$inferSelect;
