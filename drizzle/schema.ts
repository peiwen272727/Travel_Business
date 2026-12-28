import {
  boolean,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";
import {
  inquiryStatuses,
  type Estimate,
  type TripConfig,
} from "../shared/travel";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  /** Current Manus team role, separate from this site's role. */
  teamRole: varchar("teamRole", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const inquiries = mysqlTable(
  "inquiries",
  {
    id: int("id").autoincrement().primaryKey(),
    reference: varchar("reference", { length: 40 }).notNull().unique(),
    submissionId: varchar("submissionId", { length: 36 }).notNull().unique(),
    status: mysqlEnum("status", inquiryStatuses).default("new").notNull(),
    name: varchar("name", { length: 100 }).notNull(),
    country: varchar("country", { length: 80 }).notNull(),
    email: varchar("email", { length: 320 }).notNull(),
    whatsapp: varchar("whatsapp", { length: 30 }).notNull(),
    instagram: varchar("instagram", { length: 30 }).notNull(),
    facebook: varchar("facebook", { length: 250 }).notNull(),
    notes: text("notes").notNull(),
    config: json("config").$type<TripConfig>().notNull(),
    estimate: json("estimate").$type<Estimate>().notNull(),
    consent: boolean("consent").notNull(),
    consentAt: timestamp("consentAt").defaultNow().notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("inquiries_createdAt_idx").on(table.createdAt, table.id)]
);

export const inquiryNotes = mysqlTable(
  "inquiryNotes",
  {
    id: int("id").autoincrement().primaryKey(),
    inquiryId: int("inquiryId")
      .notNull()
      .references(() => inquiries.id),
    authorId: int("authorId")
      .notNull()
      .references(() => users.id),
    authorName: text("authorName").notNull(),
    text: text("text").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
  },
  table => [
    index("inquiryNotes_inquiry_createdAt_idx").on(
      table.inquiryId,
      table.createdAt,
      table.id
    ),
  ]
);

export type Inquiry = typeof inquiries.$inferSelect;
export type InquiryNote = typeof inquiryNotes.$inferSelect;
