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
2. # Global setups
global-setup.js will generate session files for each browser all at once for one particular user account(credentials.json).You can use the existing session files. If required you can generate a new one by deleting the existing one, run the existing sample test located in tests/ chat.specs.js. Durign this process when the test script takes you to the DUO page, provide the code, and click on the next button till you complete the Auth process. If for any reason you fail logging in, please delete the generated state.json file and retry. 

no-lobal-setup.js will allow the user to run tests without using any created sessions, It will launch the desired browser.

# Run tests
Using global-setup.js:
Execute your tests using Playwright's test runner to run tests with global-setup
1. To run all tests using chrome, firefox and webkit: npx playwright test --config=sessions.config.js
2. To run all tests using chrome: npx playwright test --config=sessions.config.js --project=chrome
3. To run all tests using webKit: npx playwright test --config=sessions.config.js --project=webkit
4. To run all tests using firefox: npx playwright test --config=sessions.config.js --project=firefox

5. To run by class name: npx playwright test tests/with-global-setup/basic-interaction-assistant.test.js --config=sessions.config.js --project=Chrome

Using no-global-setup.js:
Execute your tests using Playwright's test runner to run tests with no-global-setup
1. To run all tests using chrome, firefox and webkit: npx playwright test --config=no-sessions.config.js
2. To run all tests using chrome: npx playwright test --config=no-sessions.config.js --project=chrome 
3. To run all tests using webKit: npx playwright test --config=no-sessions.config.js --project=webkit
4. To run all tests using firefox: npx playwright test --config=no-sessions.config.js --project=firefox

5. To run by class name: npx playwright test tests/without-global-setup/yourtest.test.js --config=sessions.config.js --project=Chrome

Running test with UI mode:
Use the 2 commands to run group with sessions, and group without sessions:
1. using sessions: npx playwright test --config=sessions.config.js --ui
2. without the sessions: npx playwright test --config=no-sessions.config.js --ui

Run all tests including the ones without any global setup:
npm run test:all

# Project Structure (Design pattern: Component-Based Page Object Model)

├── global-setups
    ├── global-setup.js
    ├── no-global-setup.js
├── tests
│   ├── with-global-setup
│   │   ├── login.spec.js
│   │   └── anyOther.spec.js
│   ├── without-global-setup
│   │   └── standalone.spec.js
│   └── ...  // other test files
├── components
    ├── header
    ├── prompt
    ├── left-menu
    ├── right-menu
├── pages
│   ├── login.page.js
│   └── dashboard.page.js
└── utils
    ├── helper.js
    ├── Assertions.js
    └── ...  // other utility files
├── sessions.config.js
├── no-sessions.config.js

# Compile project
The following command line will compile project and also inspect code:
npx eslint . --ignore-pattern 'html-report/**' --ignore-pattern 'test-data/**'

# Documenting Playwright Methods
Use JSDoc comments to provide details about your methods.

This framework simplifies the process of managing browser state and performing complex interactions, allowing you to focus on writing and maintaining your test cases.

For more details, refer to the documentation provided within this repository.