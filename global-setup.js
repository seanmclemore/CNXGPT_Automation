const { chromium } = require('@playwright/test');
const fs = require('fs');
const path = require('path');

// Path for the state file and config file
const statePath = path.resolve(__dirname, 'state.json');
const credentialsPath = path.resolve(__dirname, 'credentials.json');

// Function to read credentials from a JSON file
function readCredentials() {
    console.log('Credentials path:', credentialsPath); // Debugging line
    if (fs.existsSync(credentialsPath)) {
        return JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));
    } else {
        throw new Error('Credentials file not found.');
    }
}

// Function to launch the browser
async function launchBrowser() {
    console.log('Launching browser...');
    return await chromium.launch({ headless: false });
}

// Function to create a context from the state
async function createContextFromState(browser) {
    console.log('Creating context from existing state...');
    return await browser.newContext({ storageState: statePath });
}

// Function to create a new context
async function createNewContext(browser) {
    console.log('Creating a new context...');
    return await browser.newContext();
}

// Function to perform login
async function performLogin(page) {
    console.log('Performing login...');
    try {
         // Load credentials
         const credentials = readCredentials();
         const { email, password } = credentials;

        // Navigate to the login page
        await page.goto('https://cnxgpt-qa.azurewebsites.net/', { waitUntil: 'networkidle' });
        console.log('Navigated to the login page.');

        // Check if the sign-in button is visible
        const signInButton = page.locator('p:text("Sign in")');
        if (await signInButton.isVisible()) {
            await signInButton.click();
            console.log('Clicked the "Sign in" button.');

            // Fill in the email and submit
            await page.fill('input[type="email"]', email);
            await page.click('input[type="submit"]');
            console.log('Filled in email and submitted.');

            // Wait for password input to be visible and then fill it
            await page.waitForSelector('#passwordInput', { state: 'visible', timeout: 30000 });
            await page.fill('#passwordInput', password);
            await page.click('#submitButton');
            console.log('Filled in password and submitted.');

            // Use this time to type your DUO code manually from the UI
            await page.waitForTimeout(25000); 
            console.log('Waited for login to complete.');
        } else {
            console.log('Sign in button not found. Assuming already logged in.');
        }
    } catch (error) {
        console.error('Error during login:', error);
        throw error;
    }
}

// Function to save the authentication state
async function saveAuthState(context) {
    console.log('Saving authentication state...');
    await context.storageState({ path: statePath });
    console.log('State file has been created successfully.');
}

// Global setup function
async function globalSetup() {
    console.log('Starting global setup...');
    
    const browser = await launchBrowser();
    let context;

    try {
        if (fs.existsSync(statePath)) {
            context = await createContextFromState(browser);
        } else {
            context = await createNewContext(browser);
            const page = await context.newPage();
            await performLogin(page);
            await saveAuthState(context);
            await page.close();
        }
    } catch (error) {
        console.error('Global setup failed:', error);
        throw error;
    } finally {
        console.log('Closing browser.');
        await browser.close();
    }
}

module.exports = globalSetup;