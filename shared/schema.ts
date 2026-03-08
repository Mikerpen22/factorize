import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, date, timestamp, integer, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const factorReturns = pgTable("factor_returns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: text("date").notNull(),
  factorName: text("factor_name").notNull(),
  returnValue: real("return_value").notNull(),
  source: text("source").notNull(),
}, (table) => [
  index("idx_factor_returns_date_factor").on(table.date, table.factorName),
  index("idx_factor_returns_source").on(table.source),
]);

export const macroData = pgTable("macro_data", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  date: text("date").notNull(),
  seriesName: text("series_name").notNull(),
  value: real("value"),
  source: text("source").notNull().default("FRED"),
}, (table) => [
  index("idx_macro_data_date_series").on(table.date, table.seriesName),
  index("idx_macro_data_source").on(table.source),
]);

export const dataFetchLog = pgTable("data_fetch_log", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  source: text("source").notNull(),
  lastFetched: timestamp("last_fetched").notNull().defaultNow(),
  status: text("status").notNull(),
  recordCount: integer("record_count"),
  errorMessage: text("error_message"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertFactorReturnSchema = createInsertSchema(factorReturns).omit({ id: true });
export const insertMacroDataSchema = createInsertSchema(macroData).omit({ id: true });
export const insertDataFetchLogSchema = createInsertSchema(dataFetchLog).omit({ id: true });

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type FactorReturn = typeof factorReturns.$inferSelect;
export type InsertFactorReturn = z.infer<typeof insertFactorReturnSchema>;
export type MacroData = typeof macroData.$inferSelect;
export type InsertMacroData = z.infer<typeof insertMacroDataSchema>;
export type DataFetchLog = typeof dataFetchLog.$inferSelect;
export type InsertDataFetchLog = z.infer<typeof insertDataFetchLogSchema>;
