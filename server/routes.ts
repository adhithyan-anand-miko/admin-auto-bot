// API routes for Scaler Onboarding system
import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { processJob } from "./services/jobProcessor";
import { generateEmail } from "./services/emailGen";
import {
  getAdminDirectoryClient,
  suspendUser,
  reactivateUser,
} from "./services/googleWorkspace";
import { isAuthenticated } from "./googleAuth";

export async function registerRoutes(app: Express): Promise<Server> {
  // Redirect /api/login to Google Auth
  app.get("/api/login", (req, res) => {
    res.redirect("/api/auth/google");
  });

  // Auth route - Get current user
  app.get("/api/auth/user", isAuthenticated, async (req: any, res) => {
    try {
      // For Google OAuth, user info is directly on req.user
      const userId = req.user.id;
      const email = req.user.emails?.[0]?.value;
      // Optionally fetch or create a user in your DB here
      res.json({ id: userId, email, ...req.user });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Stats endpoint - Dashboard statistics
  app.get("/api/stats", isAuthenticated, async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      console.error("Error fetching stats:", error);
      res.status(500).json({ message: "Failed to fetch stats" });
    }
  });

  // Jobs endpoints
  app.get("/api/jobs", isAuthenticated, async (req, res) => {
    try {
      const jobs = await storage.getAllJobs();
      
      // Fetch candidate for each job
      const jobsWithCandidates = await Promise.all(
        jobs.map(async (job) => {
          const candidate = await storage.getCandidateById(job.candidateId);
          return { ...job, candidate };
        })
      );

      res.json(jobsWithCandidates);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      res.status(500).json({ message: "Failed to fetch jobs" });
    }
  });

  app.get("/api/jobs/recent", isAuthenticated, async (req, res) => {
    try {
      const jobs = await storage.getRecentJobs(10);
      
      // Fetch candidate for each job
      const jobsWithCandidates = await Promise.all(
        jobs.map(async (job) => {
          const candidate = await storage.getCandidateById(job.candidateId);
          return { ...job, candidate };
        })
      );

      res.json(jobsWithCandidates);
    } catch (error) {
      console.error("Error fetching recent jobs:", error);
      res.status(500).json({ message: "Failed to fetch recent jobs" });
    }
  });

  app.get("/api/jobs/:id", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid job ID" });
      }

      const job = await storage.getJobById(id);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      const candidate = await storage.getCandidateById(job.candidateId);
      const logs = await storage.getLogsByJobId(id);

      res.json({ ...job, candidate, logs });
    } catch (error) {
      console.error("Error fetching job:", error);
      res.status(500).json({ message: "Failed to fetch job" });
    }
  });

  app.post("/api/jobs/:id/retry", isAuthenticated, async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ message: "Invalid job ID" });
      }

      const job = await storage.getJobById(id);
      if (!job) {
        return res.status(404).json({ message: "Job not found" });
      }

      // Reset job to pending status
      await storage.updateJob(id, {
        status: "pending",
        lastError: null,
      });

      await storage.createLog({
        jobId: id,
        level: "info",
        message: "Job manually retried by admin",
      });

      // Process the job immediately
      processJob(id).catch((error) => {
        console.error(`Error processing retried job ${id}:`, error);
      });

      res.json({ message: "Job queued for retry" });
    } catch (error) {
      console.error("Error retrying job:", error);
      res.status(500).json({ message: "Failed to retry job" });
    }
  });

  // Admin endpoints
  app.post("/api/admin/suspend-user", isAuthenticated, async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
      const adminAccount = process.env.GOOGLE_ADMIN_ACCOUNT;

      if (!serviceAccountJson || !adminAccount) {
        return res.status(503).json({
          message: "Google Workspace credentials not configured",
        });
      }

      const adminClient = getAdminDirectoryClient(
        serviceAccountJson,
        adminAccount
      );
      await suspendUser(adminClient, email);

      // Update candidate status in database
      const candidate = await storage.getCandidateByEmail(email);
      if (candidate) {
        await storage.updateCandidate(candidate.id, { status: "suspended" });
      }

      res.json({ message: "User suspended successfully" });
    } catch (error: any) {
      console.error("Error suspending user:", error);
      res.status(500).json({
        message: error.message || "Failed to suspend user",
      });
    }
  });

  app.post("/api/admin/reactivate-user", isAuthenticated, async (req, res) => {
    try {
      const { email } = req.body;
      if (!email) {
        return res.status(400).json({ message: "Email is required" });
      }

      const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
      const adminAccount = process.env.GOOGLE_ADMIN_ACCOUNT;

      if (!serviceAccountJson || !adminAccount) {
        return res.status(503).json({
          message: "Google Workspace credentials not configured",
        });
      }

      const adminClient = getAdminDirectoryClient(
        serviceAccountJson,
        adminAccount
      );
      await reactivateUser(adminClient, email);

      // Update candidate status in database
      const candidate = await storage.getCandidateByEmail(email);
      if (candidate) {
        await storage.updateCandidate(candidate.id, { status: "active" });
      }

      res.json({ message: "User reactivated successfully" });
    } catch (error: any) {
      console.error("Error reactivating user:", error);
      res.status(500).json({
        message: error.message || "Failed to reactivate user",
      });
    }
  });

  app.post("/api/admin/override-email", isAuthenticated, async (req, res) => {
    try {
      const { candidateId, newEmail } = req.body;
      if (!candidateId || !newEmail) {
        return res.status(400).json({
          message: "Candidate ID and new email are required",
        });
      }

      const candidate = await storage.getCandidateByEmail(candidateId);
      if (!candidate) {
        return res.status(404).json({ message: "Candidate not found" });
      }

      await storage.updateCandidate(candidate.id, { email: newEmail });

      res.json({ message: "Email overridden successfully" });
    } catch (error: any) {
      console.error("Error overriding email:", error);
      res.status(500).json({
        message: error.message || "Failed to override email",
      });
    }
  });

  // Google Sheets API endpoint
  app.get("/api/sheets/data", isAuthenticated, async (req, res) => {
    try {
      const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
      const spreadsheetId = req.query.spreadsheetId as string;
      const range = req.query.range as string;
      if (!serviceAccountJson || !spreadsheetId || !range) {
        return res.status(400).json({ message: "Missing required parameters" });
      }
      const { fetchSheetData } = await import("./services/googleWorkspace");
      const data = await fetchSheetData(serviceAccountJson, spreadsheetId, range);
      res.json({ values: data });
    } catch (error: any) {
      console.error("Error fetching sheet data:", error);
      res.status(500).json({ message: error.message || "Failed to fetch sheet data" });
    }
  });

  // Google Sheets Sync endpoint: syncs sheet data with candidates table
  app.post("/api/sheets/sync", isAuthenticated, async (req, res) => {
    try {
      const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
      const spreadsheetId = process.env.GOOGLE_SHEET_ID;
      const sheetRange = process.env.GOOGLE_SHEET_RANGE || "Sheet1!A1:Z1000";
      if (!serviceAccountJson || !spreadsheetId) {
        return res.status(400).json({ message: "Missing Google Sheets config" });
      }
      const { fetchSheetData } = await import("./services/googleWorkspace");
      const rows = await fetchSheetData(serviceAccountJson, spreadsheetId, sheetRange);
      if (!rows || rows.length < 2) {
        return res.status(200).json({ message: "No data found in sheet" });
      }
      const header = rows[0].map((h: string) => h.trim());
      const dataRows = rows.slice(1);
      const idx = (col: string) => header.findIndex((h: string) => h.toLowerCase() === col.toLowerCase());
      const fullNameIdx = idx("Full Name");
      const personalEmailIdx = idx("Personal Email ID");
      const designationIdx = idx("Designation");
      const departmentIdx = idx("Department");
      let upserted = 0;
      for (const row of dataRows) {
        const fullName = row[fullNameIdx]?.trim();
        const personalEmail = row[personalEmailIdx]?.trim();
        const designation = row[designationIdx]?.trim();
        const department = row[departmentIdx]?.trim();
        // Only process if Official Email ID is blank
        const officialEmailIdx = idx("Official Email ID");
        const officialEmail = officialEmailIdx !== -1 ? row[officialEmailIdx]?.trim() : "";
        if (officialEmail) continue;
        if (!fullName || !personalEmail) continue;
        const [firstName, ...rest] = fullName.split(" ");
        const lastName = rest.join(" ") || firstName;
        // Upsert by personal email
        const existing = await storage.getCandidateByEmail(personalEmail);
        if (existing) {
          await storage.updateCandidate(existing.id, { firstName, lastName, designation, department, personalEmail });
        } else {
          await storage.createCandidate({ firstName, lastName, designation, department, personalEmail });
        }
        upserted++;
      }
      res.json({ message: `Sheet sync complete. Upserted ${upserted} candidates.` });
    } catch (error: any) {
      console.error("Error syncing sheet data:", error);
      res.status(500).json({ message: error.message || "Failed to sync sheet data" });
    }
  });

  // Webhook endpoint for Google Sheets Apps Script
  app.post("/api/webhook/candidate", async (req, res) => {
    try {
      const { headers, row, secret } = req.body;

      // Verify webhook secret
      const webhookSecret = process.env.WEBHOOK_SECRET;
      if (webhookSecret && secret !== webhookSecret) {
        return res.status(401).json({ message: "Invalid webhook secret" });
      }

      if (!headers || !row) {
        return res.status(400).json({ message: "Invalid webhook payload" });
      }

      // Parse candidate data from row
      // Assuming headers: ["First Name", "Last Name", "Role", "Designation"]
      const candidateData: any = {};
      headers.forEach((header: string, index: number) => {
        const value = row[index];
        switch (header.toLowerCase()) {
          case "first name":
          case "firstname":
            candidateData.firstName = value;
            break;
          case "last name":
          case "lastname":
            candidateData.lastName = value;
            break;
          case "role":
            candidateData.role = value;
            break;
          case "designation":
            candidateData.designation = value;
            break;
          case "candidate id":
          case "candidateid":
            candidateData.candidateId = value;
            break;
        }
      });

      if (!candidateData.firstName || !candidateData.lastName || !candidateData.role) {
        return res.status(400).json({
          message: "Missing required fields: firstName, lastName, role",
        });
      }

      // Create or update candidate
      let candidate;
      if (candidateData.candidateId) {
        const existing = await storage.getCandidateById(candidateData.candidateId);
        if (existing) {
          candidate = await storage.updateCandidate(existing.id, candidateData);
        } else {
          candidate = await storage.createCandidate(candidateData);
        }
      } else {
        // Generate email preview
        const emailPreview = generateEmail(
          candidateData.firstName,
          candidateData.lastName,
          candidateData.role
        );
        candidateData.email = emailPreview;
        candidate = await storage.createCandidate(candidateData);
      }

      // Create onboarding jobs
      const job = await storage.createJob({
        candidateId: candidate.id,
        type: "create_workspace_user",
        status: "pending",
      });

      await storage.createLog({
        jobId: job.id,
        level: "info",
        message: `Onboarding job created from webhook for ${candidate.firstName} ${candidate.lastName}`,
        data: { candidateId: candidate.id },
      });

      // Trigger job processing asynchronously
      processJob(job.id).catch((error) => {
        console.error(`Error processing job ${job.id}:`, error);
      });

      res.json({
        message: "Candidate onboarding initiated",
        candidateId: candidate.id,
        jobId: job.id,
      });
    } catch (error: any) {
      console.error("Error processing webhook:", error);
      res.status(500).json({
        message: error.message || "Failed to process webhook",
      });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
