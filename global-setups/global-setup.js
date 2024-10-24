import config from '../sessions.config.js';
const { baseURL } = config.use;
const { chromium, firefox, webkit } = require('@playwright/test');
const fs = require('fs');
const path = require('path');
 
// Define browser types and user data
// TODO: Generate session files for multiple users.
const browsers = {
  chromium: { instance: chromium, statePath: path.resolve(__dirname, '../sessions/state-chrome.json') },
  firefox: { instance: firefox, statePath: path.resolve(__dirname, '../sessions/state-firefox.json') },
  webkit: { instance: webkit, statePath: path.resolve(__dirname, '../sessions/state-webkit.json') },
};
const credentialsPath = path.resolve(__dirname, '../credentials.json');
 
 
// Function to read credentials from a JSON file
 
function readCredentials() {
  if (fs.existsSync(credentialsPath)) {
    return JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
  } else {
    console.log('cred: '+ fs.readFileSync(credentialsPath, 'utf8'));
    throw new Error('Credentials file not found.');
  }
}
 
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
      dir: path.resolve(__dirname, '../artifacts/videos/'),
      size: { width: 1280, height: 720 }
    }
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
    const credentials = readCredentials();
    const { email, password } = credentials;

    await page.goto(baseURL, { waitUntil: 'load' });

    const auth = "duo"; // Change as needed
    const signInButton = page.getByTestId('openid');
    await signInButton.waitFor({ state: 'visible' });
    
    if (await signInButton.isVisible()) {
      await signInButton.click();
      await page.fill('input[type="email"]', email);
      await page.click('input[type="submit"]');

      if (auth === "duo") {
        await page.locator('#username').fill(email);
        await page.locator('button[type="submit"]').click();
        await page.locator('#passwordInput').waitFor({ state: 'visible', timeout: 100000 });
        await page.fill('#passwordInput', password);
        await page.click('#submitButton');
        await page.getByRole('button', { name: 'Yes' }).click();
      } else if (auth === "blockid") {
        await page.locator('#username').fill(email);
        await page.locator('button[type="submit"]').click();
        await page.waitForTimeout(20000);
        await page.getByRole('button', { name: 'Yes' }).click();
      } else if (auth === "pipeline") {
        await page.locator('#username').fill(email);
        await page.locator('button[type="submit"]').click();
        await page.locator('#passwordInput').waitFor({ state: 'visible', timeout: 100000 });
        await page.fill('#passwordInput', password);
        await page.click('#submitButton');
      } else {
        console.log("Login failed: Unsupported authentication method");
        return false;
      }

      // Wait for an element to confirm login success
      await page.getByTestId('presets-button').waitFor({ state: 'visible' });
      return true; // Return true if login was successful
    }
    
    return false; // If signInButton was not visible
  } catch (error) {
    console.error('Error during login:', error);
    return false; // Return false on error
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
 * @param {Object} config - The Playwright configuration object.
 * @returns {Promise<void>} - A promise that resolves when the setup is complete.
 *
 */

async function globalSetup() {
  // Check if running in CI environment or if session files already exist
  const skipGlobalSetup = process.env.CI || Object.values(browsers).every(({ statePath }) => fs.existsSync(statePath));

  if (skipGlobalSetup) {
    console.log("Skipping global setup.");
    return; // Skip global setup
  }
  
  for (const [browserName, { instance, statePath }] of Object.entries(browsers)) {
    // Skip WebKit on Windows
    if (browserName === 'webkit' && process.platform === 'win32') {
      console.log('Skipping WebKit setup on Windows.');
      continue; // Skip to the next browser if the platform is Windows
    }
    // Check if the state file already exists
    if (fs.existsSync(statePath)) {
      console.log(`Session state file already exists for ${browserName}. Skipping login.`);
      continue; // Skip to the next browser if the state file exists
    }
 
    // Launch the browser and create a new context
    const browser = await instance.launch({ headless: false });
    let context;
 
    try {
      context = await createNewContext(browser);
      const page = await context.newPage();
      //await performLogin(page);
      //await saveAuthState(context, statePath);
      const loginSuccessful = await performLogin(page);
      
      if (loginSuccessful) {
        await saveAuthState(context, statePath);
      } else {
        console.log(`Login failed for ${browserName}. Session state file will not be created.`);
      }

      await page.close();
    } catch (error) {
      console.error(`Global setup failed for ${browserName}:`, error);
      throw error;
    } finally {
      if (context) await context.close(); // Ensure context is closed
      console.log(`Closing ${browserName} browser.`);
      await browser.close();
    }
  }
}
 
module.exports = globalSetup;