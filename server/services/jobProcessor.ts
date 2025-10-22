// Job processing service for onboarding automation
import { storage } from "../storage";
import { generateEmail, getRoleConfig, getDefaultOrgUnit } from "./emailGen";
import {
  getAdminDirectoryClient,
  createUser,
  generateUniqueEmail,
} from "./googleWorkspace";

// Process a job based on its type
export async function processJob(jobId: number): Promise<void> {
  const job = await storage.getJobById(jobId);
  if (!job) {
    throw new Error(`Job ${jobId} not found`);
  }

  const candidate = await storage.getCandidateById(job.candidateId);
  if (!candidate) {
    throw new Error(`Candidate ${job.candidateId} not found`);
  }

  try {
    // Update job status to in_progress
    await storage.updateJob(jobId, { status: "in_progress" });
    await storage.createLog({
      jobId,
      level: "info",
      message: `Started processing job: ${job.type}`,
    });

    switch (job.type) {
      case "create_workspace_user":
        await processWorkspaceUserCreation(jobId, candidate);
        break;

      case "invite_slack":
        await processSlackInvite(jobId, candidate);
        break;

      case "create_snipe_user":
        await processSnipeUserCreation(jobId, candidate);
        break;

      case "assign_asset":
        await processAssetAssignment(jobId, candidate);
        break;

      default:
        throw new Error(`Unknown job type: ${job.type}`);
    }

    // Mark job as completed
    await storage.updateJob(jobId, { status: "completed" });
    await storage.createLog({
      jobId,
      level: "success",
      message: `Job completed successfully`,
    });
  } catch (error: any) {
    console.error(`Error processing job ${jobId}:`, error);

    // Update job with error
    const attempts = job.attempts + 1;
    await storage.updateJob(jobId, {
      status: "failed",
      lastError: error.message || "Unknown error",
      attempts,
    });

    await storage.createLog({
      jobId,
      level: "error",
      message: `Job failed: ${error.message || "Unknown error"}`,
      data: { error: error.toString(), attempts },
    });
  }
}

// Process workspace user creation
async function processWorkspaceUserCreation(
  jobId: number,
  candidate: any
): Promise<void> {
  const serviceAccountJson = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  const adminAccount = process.env.GOOGLE_ADMIN_ACCOUNT;

  if (!serviceAccountJson || !adminAccount) {
    await storage.createLog({
      jobId,
      level: "warn",
      message:
        "Google Workspace credentials not configured. Skipping user creation (dry run mode).",
    });
    return;
  }

  try {
    const adminClient = getAdminDirectoryClient(serviceAccountJson, adminAccount);

    // Generate email if not already set
    let email = candidate.email;
    if (!email) {
      const baseEmail = generateEmail(
        candidate.firstName,
        candidate.lastName,
        candidate.role
      );
      email = await generateUniqueEmail(adminClient, baseEmail);

      // Update candidate with generated email
      await storage.updateCandidate(candidate.id, { email });
      await storage.createLog({
        jobId,
        level: "info",
        message: `Generated unique email: ${email}`,
      });
    }

    // Get role config for org unit
    const roleConfig = getRoleConfig(candidate.role);
    const orgUnit = roleConfig?.org_unit || getDefaultOrgUnit();

    // Create Google Workspace user
    const userPayload = {
      primaryEmail: email,
      name: {
        givenName: candidate.firstName,
        familyName: candidate.lastName,
      },
      password: generateRandomPassword(),
      orgUnitPath: `/${orgUnit}`,
    };

    const result = await createUser(adminClient, userPayload);

    // Update candidate with workspace ID
    await storage.updateCandidate(candidate.id, {
      workspaceId: result.id,
      status: "active",
    });

    await storage.createLog({
      jobId,
      level: "success",
      message: `Created Google Workspace user: ${email}`,
      data: { workspaceId: result.id, email, orgUnit },
    });
  } catch (error: any) {
    await storage.createLog({
      jobId,
      level: "error",
      message: `Failed to create Google Workspace user: ${error.message}`,
      data: { error: error.toString() },
    });
    throw error;
  }
}

// Process Slack invite (placeholder - requires Slack SCIM or API)
async function processSlackInvite(jobId: number, candidate: any): Promise<void> {
  await storage.createLog({
    jobId,
    level: "info",
    message: "Slack integration not yet implemented. Skipping invite.",
  });
  // TODO: Implement Slack invite using SCIM API or Web API
}

// Process Snipe-IT user creation (placeholder)
async function processSnipeUserCreation(
  jobId: number,
  candidate: any
): Promise<void> {
  await storage.createLog({
    jobId,
    level: "info",
    message: "Snipe-IT integration not yet implemented. Skipping user creation.",
  });
  // TODO: Implement Snipe-IT user creation
}

// Process asset assignment (placeholder)
async function processAssetAssignment(
  jobId: number,
  candidate: any
): Promise<void> {
  await storage.createLog({
    jobId,
    level: "info",
    message: "Asset assignment not yet implemented. Skipping.",
  });
  // TODO: Implement asset assignment via Snipe-IT API
}

// Generate a random password for Google Workspace users
function generateRandomPassword(): string {
  const length = 16;
  const charset =
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  let password = "";
  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * charset.length);
    password += charset[randomIndex];
  }
  return password;
}

// Background worker to process pending jobs
export async function startJobWorker(intervalMs: number = 30000): Promise<void> {
  console.log("Starting job worker...");

  async function processNextJob() {
    try {
      const jobs = await storage.getAllJobs();
      const pendingJobs = jobs.filter(
        (job) => job.status === "pending" || job.status === "failed"
      );

      if (pendingJobs.length > 0) {
        const nextJob = pendingJobs[0];
        console.log(`Processing job ${nextJob.id} (${nextJob.type})...`);
        await processJob(nextJob.id);
      }
    } catch (error) {
      console.error("Error in job worker:", error);
    }
  }

  // Process jobs on interval
  setInterval(processNextJob, intervalMs);

  // Process immediately on start
  processNextJob();
}
