# Playwright Testing Framework
This framework is designed for end-to-end testing using Playwright with JavaScript. It provides a robust setup for automated browser interactions and state management.

# Key Features:
1.	Global Setup: Utilizes a global setup script to handle authentication and browser context creation. If the authentication state is not found, it performs a login using credentials stored in a separate JSON file. The global setup will create 1 session for each browser.
2.	Configurable: Easily configurable with a separate configuration file and user credentials for flexible management of testing environments.
3.	State Management: Stores and reuses browser state between test runs to save time and improve efficiency.
4. Design pattern: Component-Based Page Object Model

# Setup:
1. Intall Node.js latest version
2. Install Dependencies: Ensure you have all necessary packages installed using: npm init playwright@latest

# Configuration:
1. Update the credentials.json file with your login credentials.
2. Global-setup.js will generate session files for each browser all at once for one particular user account(credentials.json).You can use the existing session files. If required you can generate a new one by deleting the existing one, run the existing sample test located in tests/ chat.specs.js. Durign this process when the test script takes you to the DUO page, provide the code, and click on the next button till you complete the Auth process. If for any reason you fail logging in, please delete the generated state.json file and retry.

# Run tests
Execute your tests using Playwright's test runner: 
1. To run all tests using chrome, firefox and webkit: npx playwright test
2. To run all tests using chrome: npx playwright test --project="chrome"
3. To run all tests using webKit: npx playwright test --project="webkit"
3. To run all tests using firefox: npx playwright test --project="firefox"

# Documenting Playwright Methods
Use JSDoc comments to provide details about your methods.

This framework simplifies the process of managing browser state and performing complex interactions, allowing you to focus on writing and maintaining your test cases.

For more details, refer to the documentation provided within this repository.