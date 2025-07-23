import { pgTable, text, serial, integer, decimal, date, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const vendors = pgTable("vendors", {
  id: serial("id").primaryKey(),
  number: text("number").notNull().unique(),
  name: text("name").notNull(),
});

export const dailySales = pgTable("daily_sales", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id").notNull(),
  date: date("date").notNull(),
  phoneAmount: decimal("phone_amount", { precision: 10, scale: 2 }).default("0"),
  tvAmount: decimal("tv_amount", { precision: 10, scale: 2 }).default("0"),
  startingDifference: decimal("starting_difference", { precision: 10, scale: 2 }).default("0"),
});

export const tvSalesHistory = pgTable("tv_sales_history", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const phoneSalesHistory = pgTable("phone_sales_history", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  date: date("date").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
});

export const insertVendorSchema = createInsertSchema(vendors).pick({
  number: true,
  name: true,
});

export const insertDailySalesSchema = createInsertSchema(dailySales).pick({
  vendorId: true,
  date: true,
  phoneAmount: true,
  tvAmount: true,
  startingDifference: true,
});

export const insertTvSalesSchema = createInsertSchema(tvSalesHistory).pick({
  vendorId: true,
  amount: true,
});

export const insertPhoneSalesSchema = createInsertSchema(phoneSalesHistory).pick({
  vendorId: true,
  amount: true,
  date: true,
});

export type Vendor = typeof vendors.$inferSelect;
export type InsertVendor = z.infer<typeof insertVendorSchema>;
export type DailySales = typeof dailySales.$inferSelect;
export type InsertDailySales = z.infer<typeof insertDailySalesSchema>;
export type TvSalesHistory = typeof tvSalesHistory.$inferSelect;
export type InsertTvSales = z.infer<typeof insertTvSalesSchema>;
export type PhoneSalesHistory = typeof phoneSalesHistory.$inferSelect;
export type InsertPhoneSales = z.infer<typeof insertPhoneSalesSchema>;
