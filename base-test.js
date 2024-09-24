const fs = require('fs');
const path = require('path');
const { LoginPage } = require('./pages/login-page');

class BaseTest {
    constructor(page, projectName) {
        this.page = page;
        this.sessionFilePath = path.join(__dirname, 'sessions', `state-${projectName}.json`);
    }

    async loadSession() {
        console.log(`Task: Trying to read session file: ${this.sessionFilePath}`);
        
        if (!fs.existsSync(this.sessionFilePath)) {
            throw new Error(`Session file does not exist at path: ${this.sessionFilePath}`);
        }

        try {
            const sessionData = JSON.parse(fs.readFileSync(this.sessionFilePath, 'utf-8'));
            console.log(`Task: Successfully read session file: ${this.sessionFilePath}`);
            
            await this.page.context().addCookies(sessionData.cookies);
            console.log('Task: Added cookies to page context');

            const localStorageData = sessionData.localStorage || {};
            for (const [key, value] of Object.entries(localStorageData)) {
                localStorage.setItem(key, value);
            }
            console.log('Task: Local storage loaded successfully.');
        } catch (error) {
            console.error('Error loading session:', error);
            throw error; // Rethrow to indicate failure
        }
    }

    async setup() {
        console.log('Task: SETUP in progress...');
        await this.loadSession();
        console.log('Task: Load session: OK');
        
        await this.page.goto('/');
        console.log('Task: Navigated to the home page');

        const loginPage = new LoginPage(this.page);
        await loginPage.tryClickSignInButton();
        console.log('Task: Click on sign-in button: OK');
    }

    async teardown() {
        console.log('Task: Closing session...');
        await this.page.context().close();
        console.log('Session closed successfully.');
    }

    static async createContext(browser) {
        const context = await browser.newContext();
        const page = await context.newPage();
        return { context, page };
    }
}

module.exports = BaseTest;