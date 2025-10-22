// Scaler Onboarding System - Database Schema
// Following Replit Auth blueprint and database blueprint guidelines

import { sql } from "drizzle-orm";
import { relations } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
// (IMPORTANT) This table is mandatory for Replit Auth, don't drop it.
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export type UpsertUser = typeof users.$inferInsert;
export type User = typeof users.$inferSelect;

// Candidates table - stores information about people being onboarded
export const candidates = pgTable("candidates", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  firstName: varchar("first_name").notNull(),
  lastName: varchar("last_name").notNull(),
  designation: varchar("designation"),
  department: varchar("department"),
  personalEmail: varchar("personal_email").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const candidatesRelations = relations(candidates, ({ many }) => ({
  jobs: many(jobs),
}));

export const insertCandidateSchema = createInsertSchema(candidates).omit(
  "id",
  "createdAt",
  "updatedAt"
);

export type InsertCandidate = z.infer<typeof insertCandidateSchema>;
export type Candidate = typeof candidates.$inferSelect;

// Jobs table - tracks onboarding tasks
export const jobs = pgTable("jobs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  candidateId: integer("candidate_id")
    .notNull()
    .references(() => candidates.id),
  type: varchar("type").notNull(), // create_workspace_user, invite_slack, create_snipe_user, assign_asset
  status: varchar("status").notNull().default("pending"), // pending, in_progress, completed, failed
  details: jsonb("details"), // Additional metadata for the job
  attempts: integer("attempts").notNull().default(0),
  lastError: text("last_error"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  candidate: one(candidates, {
    fields: [jobs.candidateId],
    references: [candidates.id],
  }),
  logs: many(logs),
}));

export const insertJobSchema = createInsertSchema(jobs).omit(
  "id",
  "createdAt",
  "updatedAt"
);

export type InsertJob = z.infer<typeof insertJobSchema>;
export type Job = typeof jobs.$inferSelect;

// Logs table - detailed logging for each job step
export const logs = pgTable("logs", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobs.id),
  level: varchar("level").notNull(), // info, warn, error, success
  message: text("message").notNull(),
  data: jsonb("data"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const logsRelations = relations(logs, ({ one }) => ({
  job: one(jobs, {
    fields: [logs.jobId],
    references: [jobs.id],
  }),
}));

export const insertLogSchema = createInsertSchema(logs).omit(
  "id",
  "createdAt"
);

export type InsertLog = z.infer<typeof insertLogSchema>;
export type Log = typeof logs.$inferSelect;

// Combined types for API responses
export type CandidateWithJobs = Candidate & {
  jobs: (Job & { logs: Log[] })[];
};

export type JobWithDetails = Job & {
  candidate: Candidate;
  logs: Log[];
};
