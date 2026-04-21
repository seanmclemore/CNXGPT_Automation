import { mkdirSync, mkdtempSync, writeFileSync, existsSync, rmSync } from "fs";
import { resolve, join } from "path";
import { tmpdir } from "os";
import { Buffer } from "buffer";

const REPO_ORG = "cnx-genai.visualstudio.com";
const REPO_PROJECT = "CNXChatGPT";
const REPO_NAME = "CNXChatGPT";

const LANGUAGES_JSON_PATH = "config/translations/languages.json";
const TRANSLATIONS_DIR_PATH = "client/src/localization/languages";

/**
 * Resolves translation files by fetching from the Azure DevOps git server.
 * Auth is handled automatically via the system git credential helper
 * (macOS Keychain locally, System.AccessToken in CI).
 *
 * Falls back to previously cached files if the fetch has already been done.
 *
 * @param {string} outputDir - Directory to write files to
 * @returns {{ languagesPath: string, translationsDir: string }}
 */
export async function resolveTranslations(outputDir) {
  const languagesOutputPath = resolve(outputDir, "languages.json");
  const translationsOutputDir = resolve(outputDir, "languages");

  // Use cached files if already fetched
  if (existsSync(languagesOutputPath) && existsSync(translationsOutputDir)) {
    console.log("[fetch-translations] Using previously cached translation files.");
    return { languagesPath: languagesOutputPath, translationsDir: translationsOutputDir };
  }

  return fetchTranslationsFromApi({ outputDir });
}

/**
 * Creates a unique temp directory for translation files.
 * @returns {string} Path to the created temp directory
 */
export function createTranslationsTempDir() {
  return mkdtempSync(join(tmpdir(), "cnxgpt-translations-"));
}

/**
 * Cleans up the temp directory.
 * @param {string} dirPath - Path to remove
 */
export function cleanupTranslationsDir(dirPath) {
  try {
    rmSync(dirPath, { recursive: true, force: true });
    console.log(`[fetch-translations] Cleaned up temp dir: ${dirPath}`);
  } catch (error) {
    console.warn(`[fetch-translations] Failed to clean up ${dirPath}: ${error.message}`);
  }
}

/**
 * Retrieves the Azure DevOps PAT from the TRANSLATION_PAT environment variable.
 *
 * @returns {{ username: string, password: string }}
 */
function getGitCredentials() {
  const pat = process.env.TRANSLATION_PAT;
  if (!pat) {
    throw new Error(
      "[fetch-translations] TRANSLATION_PAT environment variable is not set. " +
        "Add it to your .env file or pass it as an environment variable."
    );
  }

  console.log("[fetch-translations] Using TRANSLATION_PAT from environment.");
  return { username: "pat", password: pat };
}

/**
 * Resolves the latest sprint branch from the repository by querying the Azure DevOps refs API.
 * Sprint branches follow the naming convention sprint/YYYYMMDD, so lexicographic sort is sufficient.
 */
async function resolveLatestSprintBranch(authHeader) {
  const url =
    `https://${REPO_ORG}/${REPO_PROJECT}/_apis/git/repositories/${REPO_NAME}/refs` +
    `?filter=heads/sprint/&api-version=7.0`;

  const response = await fetch(url, { headers: { Authorization: authHeader } });
  if (!response.ok) {
    throw new Error(`[fetch-translations] Failed to list sprint branches (${response.status}): ${response.statusText}`);
  }

  const data = await response.json();
  const sprintBranches = (data.value || [])
    .map((ref) => ref.name.replace("refs/heads/", ""))
    .filter((name) => /^sprint\/\d{8}$/.test(name))
    .sort();

  if (sprintBranches.length === 0) {
    console.warn("[fetch-translations] No sprint/YYYYMMDD branches found — falling back to 'develop'.");
    return "develop";
  }

  const latest = sprintBranches[sprintBranches.length - 1];
  console.log(`[fetch-translations] Resolved latest sprint branch: ${latest}`);
  return latest;
}

/**
 * Fetches a single file from Azure DevOps Git repository using the REST API.
 */
async function fetchFileFromRepo(filePath, authHeader, branch) {
  const encodedPath = encodeURIComponent(filePath);
  const encodedBranch = encodeURIComponent(branch);
  const url =
    `https://${REPO_ORG}/${REPO_PROJECT}/_apis/git/repositories/${REPO_NAME}/items` +
    `?path=${encodedPath}&versionDescriptor.version=${encodedBranch}` +
    `&versionDescriptor.versionType=branch&api-version=7.0`;

  const response = await fetch(url, {
    headers: { Authorization: authHeader },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch ${filePath} (${response.status}): ${response.statusText}`);
  }

  return await response.text();
}

/**
 * Fetches all translation files from the CNXChatGPT repo via Azure DevOps API.
 * Credentials are resolved from the system git credential helper — no env vars needed.
 *
 * @param {object} [options]
 * @param {string} [options.branch] - Branch to fetch from
 * @param {string} [options.outputDir] - Directory to save files to
 * @returns {Promise<{languagesPath: string, translationsDir: string}>}
 */
export async function fetchTranslationsFromApi({ branch, outputDir } = {}) {
  const translationsOutputDir = resolve(outputDir, "languages");

  mkdirSync(outputDir, { recursive: true });
  mkdirSync(translationsOutputDir, { recursive: true });

  const creds = getGitCredentials();
  const authHeader = `Basic ${Buffer.from(`${creds.username}:${creds.password}`).toString("base64")}`;

  const resolvedBranch = branch ?? (await resolveLatestSprintBranch(authHeader));
  console.log(`[fetch-translations] Fetching from ${REPO_NAME} branch: ${resolvedBranch}`);

  const languagesContent = await fetchFileFromRepo(LANGUAGES_JSON_PATH, authHeader, resolvedBranch);
  const languagesOutputPath = resolve(outputDir, "languages.json");
  writeFileSync(languagesOutputPath, languagesContent, "utf-8");

  const languages = JSON.parse(languagesContent);
  const allCodes = [...new Set([...Object.keys(languages), "en-US"])];
  let downloaded = 0;
  let failed = 0;

  for (const code of allCodes) {
    try {
      const content = await fetchFileFromRepo(`${TRANSLATIONS_DIR_PATH}/${code}.ts`, authHeader, resolvedBranch);
      writeFileSync(resolve(translationsOutputDir, `${code}.ts`), content, "utf-8");
      downloaded++;
    } catch (error) {
      console.warn(`[fetch-translations] Failed to download ${code}.ts: ${error.message}`);
      failed++;
    }
  }

  console.log(`[fetch-translations] Done. Downloaded: ${downloaded}, Failed: ${failed}`);
  return { languagesPath: languagesOutputPath, translationsDir: translationsOutputDir };
}
