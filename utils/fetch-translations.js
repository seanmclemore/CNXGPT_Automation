import { mkdirSync, mkdtempSync, writeFileSync, existsSync, rmSync } from "fs";
import { resolve, join } from "path";
import { tmpdir } from "os";
import { Buffer } from "buffer";

const REPO_ORG = "cnx-genai.visualstudio.com";
const REPO_PROJECT = "CNXChatGPT";
const REPO_NAME = "CNXChatGPT";
// TODO: Update to "develop" once IXHS-4212 translations branch is merged
const DEFAULT_BRANCH = "story/IXHS-4212-language-translation-automation";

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
 * Fetches a single file from Azure DevOps Git repository using the REST API.
 * Auth credentials are obtained from the system git credential helper.
 */
async function fetchFileFromRepo(filePath, authHeader, branch = DEFAULT_BRANCH) {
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
export async function fetchTranslationsFromApi({ branch = DEFAULT_BRANCH, outputDir } = {}) {
  const translationsOutputDir = resolve(outputDir, "languages");

  mkdirSync(outputDir, { recursive: true });
  mkdirSync(translationsOutputDir, { recursive: true });

  // Get credentials from system git credential helper
  const creds = getGitCredentials();
  const authHeader = `Basic ${Buffer.from(`${creds.username}:${creds.password}`).toString("base64")}`;

  console.log(`[fetch-translations] Fetching from ${REPO_NAME} branch: ${branch}`);

  const languagesContent = await fetchFileFromRepo(LANGUAGES_JSON_PATH, authHeader, branch);
  const languagesOutputPath = resolve(outputDir, "languages.json");
  writeFileSync(languagesOutputPath, languagesContent, "utf-8");

  const languages = JSON.parse(languagesContent);
  const allCodes = [...new Set([...Object.keys(languages), "en-US"])];
  let downloaded = 0;
  let failed = 0;

  for (const code of allCodes) {
    try {
      const content = await fetchFileFromRepo(`${TRANSLATIONS_DIR_PATH}/${code}.ts`, authHeader, branch);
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
