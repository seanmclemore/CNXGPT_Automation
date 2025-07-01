import config from "./playwright.config.js";
import {
  getDetectedEnvironment,
  isCnxProdEnvironment,
  isEmployeeProdEnvironment,
  isEUProdEnvironment,
  isInternalProdEnvironment,
  shouldSkipSessionFile,
} from "./utils/env-helper.js";
const { baseURL } = config.use;
const { chromium } = require("@playwright/test");
const fs = require("fs");
const path = require("path");
const statePath = path.resolve(__dirname, "sessions/browser-session.json");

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
  try {
    const email = process.env.email;
    const password = process.env.password;
    const authMethod = process.env.authMethod || "duo";
    if (!email || !password) {
      throw new Error("Email or password is not defined in the environment variables.");
    }
    await page.goto(baseURL);
    const signInButton = page.getByTestId("openid");
    await signInButton.waitFor({ state: "visible" });
    if (await signInButton.isVisible()) {
      await signInButton.click();
      // const currentUrl = page.url();

      if (authMethod === "duo") {
        console.log("Performing login for old environment...");
        await performDuoAuth(page, email, password);
      } else if (authMethod === "blockid") {
        await performBlockIdAuth(page, email);
      } else {
        console.log("Login failed: Unsupported authentication method");
        return false;
      }
    } else {
      console.log("Sign-in button not visible.");
      return false;
    }
    await page.getByTestId("presets-button").waitFor({ state: "visible" });
    return true;
  } catch (error) {
    console.error("Error during login:", error);
    return false;
  }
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
  console.log("Detected Environment:", getDetectedEnvironment());
  console.log("process.env.email:", process.env.email);
  if (!process.env.email.includes("concentrix")) {
    console.log("Skipping global setup, you are trying to use tests account, please use concentrix account instead.");
    return;
  }
  // Skip global setup if launching smart reply envs
  console.log("Running global setup...", baseURL);
  if (shouldSkipSessionFile()) {
    console.log("Skipping global setup for GPO environments.");
    return;
  }
  console.log("Passed email check, continuing global setup");
  // Check if running in CI environment or if session files already exist
  const skipGlobalSetup = process.env.CI || fs.existsSync(statePath);
  if (skipGlobalSetup) {
    console.log("Skipping global setup. Session file exists or CI environment detected.");
    return;
  }
  // Launch the browser and create a new context
  const browser = await chromium.launch({ headless: false });
  let context;

  try {
    context = await createNewContext(browser);
    const page = await context.newPage();
    const loginSuccessful = await performLogin(page);

    if (loginSuccessful) {
      await saveAuthState(context, statePath);
    } else {
      console.log(`Login failed for. Session state file will not be created.`);
    }

    await page.close();
  } catch (error) {
    console.error(`Global setup failed:`, error);
    throw error;
  } finally {
    if (context) {
      await context.close();
    } // Ensure context is closed
    console.log(`Closing browser.`);
    await browser.close();
  }
}

/**
 * Performs Duo authentication by filling in the provided email and password, and completing the Duo authentication flow.
 *
 * @async
 * @param {import('playwright').Page} page - Playwright page object.
 * @param {string} email - User email for sign-in.
 * @param {string} password - User password.
 * @throws {Error} Throws if any action fails or element is not found.
 * @author Sean McLemore
 */
async function performDuoAuth(page, email, password) {
  if (isEmployeeProdEnvironment() || isInternalProdEnvironment() || isEUProdEnvironment() || isCnxProdEnvironment()) {
    await page.locator("#signInName").fill(email);
    await page.locator("#continue").click();
    await page.fill('input[type="email"]', email);
    await page.click('input[type="submit"]');
    await page.locator("#username").fill(email);

    await page.locator('button[type="submit"]').click();
    await page.fill("#passwordInput", password);
    await page.click("#submitButton");
    await page.getByRole("button", { name: "Yes" }).click();
    console.log("authentication for GPO demo-stg completed.");
  } else {
    console.log("Performing login for smart reply environment...");
    await page.fill('input[type="email"]', email);
    await page.click('input[type="submit"]');
    await page.locator("#username").fill(email);
    await page.locator('button[type="submit"]').click();

    await page.locator("#passwordInput").waitFor({ state: "visible", timeout: 100000 });

    await page.fill("#passwordInput", password);
    await page.click("#submitButton");

    await page.getByRole("button", { name: "Yes" }).click();
    console.log("Old Duo authentication completed.");
  }
}

async function performBlockIdAuth(page, email) {
  await page.getByRole("textbox", { name: "Work email" }).fill(email);
  await page.getByRole("button", { name: "Next" });
  //await page.fill('input[type="email"]', email);
  await page.fill('input[type="email"]', email);
  await page.locator('input[type="submit"]').click();
  await page.locator("#username").fill(email);
  await page.locator('button[type="submit"]').click();
  await page.getByRole("button", { name: "yes" }).waitFor({ state: "visible" });
  await page.getByRole("button", { name: "Yes" }).click();
}

module.exports = globalSetup;
