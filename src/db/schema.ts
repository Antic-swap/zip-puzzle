import { pgTable, text, integer, boolean, timestamp, uuid, numeric } from "drizzle-orm/pg-core";

/**
 * Key-Value Store Table — DO NOT EDIT
 */
export const kv = pgTable("kv", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
});

/** Daily solves — one row per (fid, dateKey) */
export const dailySolves = pgTable("daily_solves", {
  id: uuid("id").primaryKey().defaultRandom(),
  fid: integer("fid").notNull(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  dateKey: text("date_key").notNull(),
  puzzleName: text("puzzle_name").notNull(),
  elapsedMs: integer("elapsed_ms").notNull(),
  moves: integer("moves").notNull(),
  hintsUsed: integer("hints_used").notNull().default(0),
  solvedAt: timestamp("solved_at").defaultNow().notNull(),
});

/** Daily streaks — one row per fid */
export const dailyStreaks = pgTable("daily_streaks", {
  fid: integer("fid").primaryKey(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  currentStreak: integer("current_streak").notNull().default(1),
  bestStreak: integer("best_streak").notNull().default(1),
  lastDateKey: text("last_date_key").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Completed social tasks per player — one row per (fid, taskType) */
export const playerTasks = pgTable("player_tasks", {
  id: uuid("id").primaryKey().defaultRandom(),
  fid: integer("fid").notNull(),
  taskType: text("task_type").notNull(), // "follow_x" | "follow_farcaster" | "join_telegram"
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});

/** Weekly scores — computed/cached score per (fid, weekKey) */
export const weeklyScores = pgTable("weekly_scores", {
  id: uuid("id").primaryKey().defaultRandom(),
  fid: integer("fid").notNull(),
  weekKey: text("week_key").notNull(), // "week-2026-03-29"
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  score: integer("score").notNull().default(0),
  streakDays: integer("streak_days").notNull().default(0),
  avgElapsedMs: integer("avg_elapsed_ms").notNull().default(0),
  taskPoints: integer("task_points").notNull().default(0),
  reputationPoints: integer("reputation_points").notNull().default(0),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Reward history — every ZIP/USDC/NFT reward ever sent */
export const rewardHistory = pgTable("reward_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  fid: integer("fid").notNull(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  rewardType: text("reward_type").notNull(), // "zip_daily" | "zip_weekly" | "usdc_custom" | "nft_weekly"
  amount: text("amount"),                    // token amount or USDC amount string
  txHash: text("tx_hash"),
  weekKey: text("week_key"),
  dateKey: text("date_key"),
  note: text("note"),                        // creator note for custom USDC rewards
  status: text("status").notNull().default("pending"), // "pending" | "sent" | "failed"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  sentAt: timestamp("sent_at"),
});

/** OG NFT whitelist — one row per whitelisted fid */
export const nftWhitelist = pgTable("nft_whitelist", {
  fid: integer("fid").primaryKey(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  completedTasks: text("completed_tasks").notNull().default("[]"), // JSON array of task ids
  qualifiedAt: timestamp("qualified_at"),   // when they first hit 100%
  status: text("status").notNull().default("pending"), // "pending" | "confirmed" | "minted"
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** ZIP distribution toggle — creator can pause/resume daily drops */
export const appConfig = pgTable("app_config", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/**
 * Tournaments — prize pool puzzle events with real entry fees
 * status: "draft" | "open" | "live" | "ended" | "distributed"
 * currency: "USDC" | "ETH"
 * distributionMode: "manual" | "auto"
 */
export const tournaments = pgTable("tournaments", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: text("title").notNull(),
  description: text("description"),
  // Puzzle (copied from custom_puzzles at creation time)
  puzzleId: text("puzzle_id"),          // ref to custom_puzzles.id (informational)
  puzzleName: text("puzzle_name").notNull(),
  puzzleGridSize: integer("puzzle_grid_size").notNull().default(7),
  puzzleDotsJson: text("puzzle_dots_json").notNull(),  // JSON DotCell[]
  // Timing
  startsAt: timestamp("starts_at").notNull(),
  durationSeconds: integer("duration_seconds").notNull().default(3600), // solve window
  // Payment
  entryFee: numeric("entry_fee", { precision: 18, scale: 6 }).notNull(), // in currency units
  currency: text("currency").notNull().default("USDC"),  // "USDC" | "ETH"
  // Prize splits (stored as integers, sum to 100)
  splitRank1: integer("split_rank1").notNull().default(30),
  splitRank2: integer("split_rank2").notNull().default(20),
  splitRank3: integer("split_rank3").notNull().default(20),
  splitTreasury: integer("split_treasury").notNull().default(30),
  // Treasury wallet (where treasury % goes)
  treasuryAddress: text("treasury_address"),
  // Distribution
  distributionMode: text("distribution_mode").notNull().default("manual"), // "manual" | "auto"
  distributedAt: timestamp("distributed_at"),
  distributionTxJson: text("distribution_tx_json"),  // JSON of tx hashes
  status: text("status").notNull().default("draft"),
  // Pool tracking
  totalPoolRaw: numeric("total_pool_raw", { precision: 18, scale: 6 }).notNull().default("0"),
  participantCount: integer("participant_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

/** Tournament entries — one row per (tournament, fid) */
export const tournamentEntries = pgTable("tournament_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  tournamentId: uuid("tournament_id").notNull(),
  fid: integer("fid").notNull(),
  username: text("username").notNull(),
  displayName: text("display_name").notNull(),
  avatarUrl: text("avatar_url"),
  walletAddress: text("wallet_address").notNull(),
  // Payment
  txHash: text("tx_hash"),              // on-chain payment tx
  amountPaid: numeric("amount_paid", { precision: 18, scale: 6 }),
  paymentStatus: text("payment_status").notNull().default("pending"), // "pending"|"confirmed"|"failed"
  // Solve result
  solvedAt: timestamp("solved_at"),
  elapsedMs: integer("elapsed_ms"),
  moves: integer("moves"),
  rank: integer("rank"),                // assigned after tournament ends
  // Payout
  prizeAmount: numeric("prize_amount", { precision: 18, scale: 6 }),
  payoutTxHash: text("payout_tx_hash"),
  payoutStatus: text("payout_status").notNull().default("none"), // "none"|"pending"|"sent"|"failed"
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
});

/** Creator-published custom puzzles — one row per published puzzle */
export const customPuzzles = pgTable("custom_puzzles", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  gridSize: integer("grid_size").notNull().default(7),
  dotsJson: text("dots_json").notNull(),   // JSON: [{row,col,number}]
  isActive: boolean("is_active").notNull().default(false),
  publishedAt: timestamp("published_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
