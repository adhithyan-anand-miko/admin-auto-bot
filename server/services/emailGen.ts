// Email generation service with role-based patterns from roles.yml
import fs from "fs";
import yaml from "js-yaml";
import path from "path";

interface RoleConfig {
  email_pattern: string;
  org_unit: string;
  slack_groups: string[];
}

interface RolesConfig {
  defaults: {
    email_domain: string;
    email_case: string;
    slack_channel: string;
    default_org_unit: string;
  };
  roles: Record<string, RoleConfig>;
}

let rolesConfig: RolesConfig | null = null;

function loadRolesConfig(): RolesConfig {
  if (rolesConfig) {
    return rolesConfig;
  }

  try {
    const rolesPath = path.join(process.cwd(), "roles.yml");
    const fileContents = fs.readFileSync(rolesPath, "utf8");
    rolesConfig = yaml.load(fileContents) as RolesConfig;
    return rolesConfig;
  } catch (error) {
    console.error("Failed to load roles.yml:", error);
    // Return default config as fallback
    return {
      defaults: {
        email_domain: "scaler.com",
        email_case: "lower",
        slack_channel: "#onboarding",
        default_org_unit: "Employees",
      },
      roles: {},
    };
  }
}

export function generateEmail(
  firstName: string,
  lastName: string,
  roleName: string
): string {
  const config = loadRolesConfig();
  const role = config.roles[roleName] || {};
  const pattern = role.email_pattern || "{firstname}.{lastname}";
  const domain = config.defaults.email_domain || "scaler.com";

  const clean = (s: string) => s.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

  let email = pattern
    .replace("{firstname}", clean(firstName))
    .replace("{lastname}", clean(lastName));

  return `${email}@${domain}`;
}

export function getRoleConfig(roleName: string): RoleConfig | undefined {
  const config = loadRolesConfig();
  return config.roles[roleName];
}

export function getDefaultDomain(): string {
  const config = loadRolesConfig();
  return config.defaults.email_domain;
}

export function getDefaultOrgUnit(): string {
  const config = loadRolesConfig();
  return config.defaults.default_org_unit;
}
