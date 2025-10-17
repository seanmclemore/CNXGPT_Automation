import * as dotenv from "dotenv";
import { environmentProfiles } from "./environmentProfiles.js";
dotenv.config();

/**
 * Returns the current environment profile based on CNXCHAT_URL env variable.
 * Defaults to UNKNOWN prod-like if not matched.
 */
export function getCurrentEnvProfile() {
  return getEnvProfile(process.env.CNXCHAT_URL || "");
}

/**
 * Checks if the current environment is Internal Prod
 */
export function isInternalProdEnvironment() {
  return getCurrentEnvProfile().name === "INTERNAL_PROD_TEST"; // update if multiple internal prod
}

/**
 * Checks if the current environment is any GPO environment (QA, Prod, Dev)
 */
export function isGpoEnvironment() {
  const name = getCurrentEnvProfile().name;
  return name.startsWith("GPO_") || name.startsWith("INTERNAL_QA");
}

/**
 * Should skip session file for these envs
 */
export function shouldSkipSessionFile() {
  const profile = getCurrentEnvProfile();
  if (!profile) {
    console.log("[shouldSkipSessionFile] No profile available → skipping session file.");
    return true;
  }
  // If environment explicitly does NOT use session, skip session file
  const result = !profile.usesSession;
  console.log(
    `[shouldSkipSessionFile] Environment: ${profile.name}, usesSession: ${profile.usesSession} => skip: ${result}`
  );
  return result;
}

export function getEnvProfile(urlOrHostname) {
  if (!urlOrHostname || urlOrHostname.trim() === "") {
    console.log("[getEnvProfile] No URL/hostname provided → skipping profile resolution.");
    return undefined;
  }
  let hostname;
  try {
    hostname = new URL(urlOrHostname).hostname;
  } catch {
    hostname = urlOrHostname;
  }

  hostname = hostname.replace(/^www\./, "");

  const profile = environmentProfiles[hostname];
  console.log("[getEnvProfile] Resolved hostname:", hostname);
  console.log("[getEnvProfile] Matched profile:", profile);

  if (!profile) {
    console.warn(`[getEnvProfile] No environment profile found for hostname: ${hostname}, using fallback profile.`);
    return {
      name: `UNKNOWN (${hostname})`,
      usesSession: true,
      hasSignInButton: false,
      rejectsCorporateEmail: false,
    };
  }

  return profile;
}
