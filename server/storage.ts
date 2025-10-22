// Storage implementation with DatabaseStorage for PostgreSQL using pg
import { pool } from "./db";
import {
  type User,
  type UpsertUser,
  type Candidate,
  type InsertCandidate,
  type Job,
  type InsertJob,
  type Log,
  type InsertLog,
} from "@shared/schema";

// Interface for storage operations
export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  createCandidate(candidate: InsertCandidate): Promise<Candidate>;
  getCandidateById(id: number): Promise<Candidate | undefined>;
  getCandidateByEmail(email: string): Promise<Candidate | undefined>;
  updateCandidate(id: number, data: Partial<Candidate>): Promise<Candidate>;
  getAllCandidates(): Promise<Candidate[]>;

  createJob(job: InsertJob): Promise<Job>;
  getJobById(id: number): Promise<Job | undefined>;
  getAllJobs(): Promise<Job[]>;
  getRecentJobs(limit?: number): Promise<Job[]>;
  updateJob(id: number, data: Partial<Job>): Promise<Job>;

  createLog(log: InsertLog): Promise<Log>;
  getLogsByJobId(jobId: number): Promise<Log[]>;

  getStats(): Promise<{
    totalCandidates: number;
    pendingJobs: number;
    failedJobs: number;
    completedJobs: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const res = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    return res.rows[0];
  }

  async upsertUser(user: UpsertUser): Promise<User> {
    const res = await pool.query(
      `INSERT INTO users (id, email, "first_name", "last_name", "profile_image_url", "created_at", "updated_at")
       VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
       ON CONFLICT (id) DO UPDATE SET
         email = EXCLUDED.email,
         "first_name" = EXCLUDED."first_name",
         "last_name" = EXCLUDED."last_name",
         "profile_image_url" = EXCLUDED."profile_image_url",
         "updated_at" = NOW()
       RETURNING *`,
      [
        user.id,
        user.email,
        user.firstName,
        user.lastName,
        user.profileImageUrl,
      ]
    );
    return res.rows[0];
  }

  // Candidate operations
  async createCandidate(candidate: any): Promise<Candidate> {
    const res = await pool.query(
      `INSERT INTO candidates
        (candidate_id, first_name, last_name, role, designation, email, workspace_id, slack_id, snipe_user_id, asset_serial, status, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,NOW(),NOW())
       RETURNING *`,
      [
        candidate.candidateId,
        candidate.firstName,
        candidate.lastName,
        candidate.role,
        candidate.designation,
        candidate.email,
        candidate.workspaceId,
        candidate.slackId,
        candidate.snipeUserId,
        candidate.assetSerial,
        candidate.status ?? "pending",
      ]
    );
    return res.rows[0];
  }

  async getCandidateById(id: number): Promise<Candidate | undefined> {
    const res = await pool.query('SELECT * FROM candidates WHERE id = $1', [id]);
    return res.rows[0];
  }

  async getCandidateByEmail(email: string): Promise<Candidate | undefined> {
    const res = await pool.query('SELECT * FROM candidates WHERE email = $1', [email]);
    return res.rows[0];
  }

  async updateCandidate(id: number, data: Partial<Candidate>): Promise<Candidate> {
    // Build dynamic SET clause
    const keys = Object.keys(data);
    const setClause = keys.map((k, i) => `"${k}" = $${i + 2}`).join(", ");
    const values = keys.map((k) => (data as any)[k]);
    const res = await pool.query(
      `UPDATE candidates SET ${setClause}, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id, ...values]
    );
    return res.rows[0];
  }

  async getAllCandidates(): Promise<Candidate[]> {
    const res = await pool.query('SELECT * FROM candidates ORDER BY created_at DESC');
    return res.rows;
  }

  // Job operations
  async createJob(job: any): Promise<Job> {
    const res = await pool.query(
      `INSERT INTO jobs
        (candidate_id, type, status, details, attempts, last_error, created_at, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,NOW(),NOW())
       RETURNING *`,
      [
        job.candidateId,
        job.type,
        job.status ?? "pending",
        job.details ?? null,
        job.attempts ?? 0,
        job.lastError ?? null,
      ]
    );
    return res.rows[0];
  }

  async getJobById(id: number): Promise<Job | undefined> {
    const res = await pool.query('SELECT * FROM jobs WHERE id = $1', [id]);
    return res.rows[0];
  }

  async getAllJobs(): Promise<Job[]> {
    const res = await pool.query('SELECT * FROM jobs ORDER BY created_at DESC');
    return res.rows;
  }

  async getRecentJobs(limit: number = 10): Promise<Job[]> {
    const res = await pool.query('SELECT * FROM jobs ORDER BY created_at DESC LIMIT $1', [limit]);
    return res.rows;
  }

  async updateJob(id: number, data: Partial<Job>): Promise<Job> {
    // Build dynamic SET clause
    const keys = Object.keys(data);
    const setClause = keys.map((k, i) => `"${k}" = $${i + 2}`).join(", ");
    const values = keys.map((k) => (data as any)[k]);
    const res = await pool.query(
      `UPDATE jobs SET ${setClause}, updated_at = NOW() WHERE id = $1 RETURNING *`,
      [id, ...values]
    );
    return res.rows[0];
  }

  // Log operations
  async createLog(log: any): Promise<Log> {
    const res = await pool.query(
      `INSERT INTO logs
        (job_id, level, message, data, created_at)
       VALUES ($1,$2,$3,$4,NOW())
       RETURNING *`,
      [
        log.jobId,
        log.level,
        log.message,
        log.data ?? null,
      ]
    );
    return res.rows[0];
  }

  async getLogsByJobId(jobId: number): Promise<Log[]> {
    const res = await pool.query(
      'SELECT * FROM logs WHERE job_id = $1 ORDER BY created_at',
      [jobId]
    );
    return res.rows;
  }

  // Stats operations
  async getStats(): Promise<{
    totalCandidates: number;
    pendingJobs: number;
    failedJobs: number;
    completedJobs: number;
  }> {
    const totalCandidates = await pool.query('SELECT COUNT(*) FROM candidates');
    const pendingJobs = await pool.query('SELECT COUNT(*) FROM jobs WHERE status = $1', ['pending']);
    const failedJobs = await pool.query('SELECT COUNT(*) FROM jobs WHERE status = $1', ['failed']);
    const completedJobs = await pool.query('SELECT COUNT(*) FROM jobs WHERE status = $1', ['completed']);
    return {
      totalCandidates: parseInt(totalCandidates.rows[0].count, 10),
      pendingJobs: parseInt(pendingJobs.rows[0].count, 10),
      failedJobs: parseInt(failedJobs.rows[0].count, 10),
      completedJobs: parseInt(completedJobs.rows[0].count, 10),
    };
  }
}

export const storage = new DatabaseStorage();
