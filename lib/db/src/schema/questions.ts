import { pgTable, serial, text } from "drizzle-orm/pg-core";

export const questionsTable = pgTable("questions", {
  id: serial("id").primaryKey(),
  textAr: text("text_ar").notNull(),
  textEn: text("text_en").notNull(),
});

export type Question = typeof questionsTable.$inferSelect;
