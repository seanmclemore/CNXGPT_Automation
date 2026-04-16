import config from "./playwright.config.js";
import { getEnvProfile, shouldSkipSessionFile } from "./utils/env-helper.js";
import { loginWithout2fa } from "./utils/login-b2c-helper.js";
import { chromium } from "@playwright/test";
import fs from "fs";
import path from "path";

const statePath = path.resolve(__dirname, "sessions/browser-session.json");
const { baseURL } = config.use;

/**
 * Creates a new browser context.
 *
 * This function initializes a new browser context from the provided browser instance.
 * A new context is useful for testing scenarios that require isolated sessions, such as
 * multiple users or distinct environments. It ensures that each context has its own
 * cookies, local storage, and session state.
 *
 * @param {import('playwright').Browser} browser - The Playwright browser object used to create the new context.
 * @returns {Promise<import('playwright').BrowserContext>} - A promise that resolves to the newly created browser context.
 */
async function createNewContext(browser) {
  return await browser.newContext({
    recordVideo: {
      dir: path.resolve(__dirname, "../artifacts/videos/"),
      size: { width: 1280, height: 720 },
    },
  });
}

/**
 * Performs the login process on a webpage using a Playwright page object.
 *
 * This function navigates to the login page, fills in the login form with hardcoded credentials,
 * and submits the form. It assumes that the login form contains fields for username and password,
 * and a submit button. It also waits for an element that indicates a successful login.
 *
 * @param {import('playwright').Page} page - The Playwright page object representing the page where the login process will be performed.
 * @returns {Promise<void>} - A promise that resolves when the login process is complete.
 */
async function performLogin(page) {
  const email = process.env.email;
  const password = process.env.password;

  if (!email || !password) {
    throw new Error("Email or password is not defined in environment variables.");
  }

  await page.goto(baseURL);
  const signInButton = page.getByTestId("openid");
  await signInButton.waitFor({ state: "visible" });

  if (await signInButton.isVisible()) {
    await signInButton.click();

    const envProfile = getEnvProfile(baseURL);
    if (!envProfile) {
      throw new Error(`No environment profile found for ${baseURL}`);
    }

    if (email.includes("concentrix")) {
      // Corporate SSO / Duo-style auth (no password needed)
      await performAuth(page, email);
    } else {
      // B2C login with email + password
      await loginWithout2fa(page, email, password);
    }
  } else {
    console.log("Sign-in button not visible.");
    return false;
  }

  // Wait for any post-login element — try multiple selectors for compatibility across UI versions
  // Localhost B2C flows may go through DeviceAuthTls/reprocess which takes ~120s
  const postLoginTimeout = process.env.CNXCHAT_URL?.includes("localhost") ? 180000 : 30000;
  await Promise.any([
    page.getByTestId("presets-button").waitFor({ state: "visible", timeout: postLoginTimeout }),
    page.getByTestId("home-button").waitFor({ state: "visible", timeout: postLoginTimeout }),
    page.getByTestId("search-bar-input").waitFor({ state: "visible", timeout: postLoginTimeout }),
  ]).catch(() => {
    throw new Error(
      `Post-login check failed: none of presets-button, home-button, or search-bar-input appeared within ${postLoginTimeout / 1000}s`
    );
  });
  return true;
}

/**
 * Saves the authentication state from a Playwright context to a file.
 *
 * This function is used to save the authentication state (cookies, local storage, etc.)
 * of a Playwright browser context to a specified file. This allows you to reuse the
 * saved state in future test runs, avoiding the need to perform login actions repeatedly.
 *
 * @param {import('playwright').BrowserContext} context - The Playwright browser context from which to save the authentication state.
 * @param {string} statePath - The path to the file where the authentication state will be saved.
 * @returns {Promise<void>} - A promise that resolves when the authentication state has been saved.
 *
 */
async function saveAuthState(context, statePath) {
  await context.storageState({ path: statePath });
}

/**
 * Initializes user sessions and performs any setup tasks required before tests run.
 *
 * This function is executed once before all tests. It is commonly used to create
 * new user sessions, initialize authentication tokens, or perform other setup
 * tasks that need to be done before the test suite starts.
 *
 * @returns {Promise<void>} - A promise that resolves when the setup is complete.
 *
 */
async function globalSetup() {
  console.log("globalSetup started");

  // Skip if SP tests or explicit flag
  if (process.env.SKIP_GLOBAL_SETUP === "true") {
    console.log("Skipping global setup because SKIP_GLOBAL_SETUP is set.");
    return;
  }
  console.log("process.env.email:", process.env.email);

  if (!process.env.email) {
    console.log("Skipping global setup: no email configured in environment variables.");
    return;
  }

  console.log("Running global setup...", baseURL);

  if (shouldSkipSessionFile()) {
    console.log("Skipping global setup due to environment profile (GPO or Internal).");
    return;
  }

  if (process.env.CI || fs.existsSync(statePath)) {
    console.log("Skipping global setup: CI environment or session file already exists.");
    return;
  }

  const browser = await chromium.launch({ headless: false });
  let context;

  try {
    context = await createNewContext(browser);
    const page = await context.newPage();

    const loginSuccessful = await performLogin(page);

    if (loginSuccessful) {
      await saveAuthState(context, statePath);
    } else {
      console.log("Login failed; session state file will not be created.");
    }

    await page.close();
  } catch (error) {
    console.error("Global setup failed:", error);
    throw error;
  } finally {
    if (context) {
      await context.close();
    }
    console.log("Closing browser.");
    await browser.close();
  }
}

/**
 * Performs blockId authentication by filling in the provided email, and completing the blockId authentication flow.
 *
 * @async
 * @param {import('playwright').Page} page - Playwright page object.
 * @param {string} email - User email for sign-in.
 * @throws {Error} Throws if any action fails or element is not found.
 * @author Sean McLemore
 */
async function performAuth(page, email) {
  await page.locator("#signInName").fill(email);
  await page.locator("#continue").click();
  await page.fill('input[type="email"]', email);
  await page.click('input[type="submit"]');
  //await page.locator("#username").fill(email);
  //await page.locator('button[type="submit"]').click();
  await page.getByRole("button", { name: "Yes" }).click();
  console.log("Duo authentication completed.");
  console.log("Selecting org...");

  const hostname = new URL(page.url()).hostname;
  const envProfile = getEnvProfile(hostname);
  console.log(`GlobalSetup env profile ${envProfile.name}`);
  // Skip organization selection for production environments
  if (!["EMPLOYEE_PROD", "EU_PROD", "CNX_PROD"].includes(envProfile.name)) {
    //This step is required if we want to generate session files using QA environments
    // await page.locator('div.organization_option:has-text("Concentrix") input[type="radio"]').check();
    //  await page.locator("#continue").click();
  } else {
    console.log(`Skipping org selection for ${envProfile.name}`);
  }
}

// noinspection JSUnusedGlobalSymbols
export default globalSetup;
