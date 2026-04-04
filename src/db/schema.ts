import { pgTable, text, integer, boolean, timestamp, uuid } from "drizzle-orm/pg-core";

/**
 * Key-Value Store Table
 *
 * Built-in table for simple key-value storage.
 * Available immediately without schema changes.
 *
 * ⚠️ CRITICAL: DO NOT DELETE OR EDIT THIS TABLE DEFINITION ⚠️
 * This table is required for the app to function properly.
 * DO NOT delete, modify, rename, or change any part of this table.
 * Removing or editing it will cause database schema conflicts and prevent
 * the app from starting.
 *
 * Use for:
 * - User preferences/settings
 * - App configuration
 * - Simple counters
 * - Temporary data
 */
export const kv = pgTable("kv", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/**
 * Daily solves — one row per (fid, dateKey).
 * Enforces one attempt per player per day.
 */
export const dailySolves = pgTable("daily_solves", {
  id: uuid("id").primaryKey().defaultRandom(),
  fid: integer("fid").notNull(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  dateKey: text("date_key").notNull(), // "2026-04-04"
  puzzleName: text("puzzle_name").notNull(),
  elapsedMs: integer("elapsed_ms").notNull(),
  moves: integer("moves").notNull(),
  hintsUsed: integer("hints_used").notNull().default(0),
  solvedAt: timestamp("solved_at").defaultNow().notNull(),
});

/**
 * Daily streaks — one row per fid, updated on each daily solve.
 */
export const dailyStreaks = pgTable("daily_streaks", {
  fid: integer("fid").primaryKey(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  currentStreak: integer("current_streak").notNull().default(1),
  bestStreak: integer("best_streak").notNull().default(1),
  lastDateKey: text("last_date_key").notNull(), // last day they solved
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});
