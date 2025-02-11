# Playwright Testing Framework

This framework is designed for end-to-end testing using Playwright with JavaScript. It provides a robust setup for automated browser interactions and state management.

# Key Features:

1. Global Setup: Utilizes a global setup script to handle authentication and browser context creation. If the authentication state is not found, it performs a login using credentials stored in a separate JSON file. The global setup will create 1 session for each browser.
2. Configurable: Easily configurable with a separate configuration file and user credentials for flexible management of testing environments.
3. State Management: Stores and reuses browser state between test runs to save time and improve efficiency.
4. Design pattern: Component-Based Page Object Model

# Setup:

1. Intall Node.js latest version
2. Install Dependencies: Ensure you have all necessary packages installed using: npm init playwright@latest

# Configuration:

1. Update the credentials.json file with your login credentials.
2. # Global setup
   global-setup.js will generate session files for each browser all at once for one particular user account(credentials.json).You can use the existing session files. If required you can generate a new one by deleting the existing one, run the existing sample test located in tests/ chat.specs.js. Durign this process when the test script takes you to the DUO page, provide the code, and click on the next button till you complete the Auth process. If for any reason you fail logging in, please delete the generated state.json file and retry.

# Run tests

Using global-setup.js:
Execute your tests using Playwright's test runner to run tests with global-setup

1. To run all tests using chrome, firefox and webkit: npx playwright test --config=sessions.config.js
2. To run all tests using chrome: npx playwright test --config=sessions.config.js --project=chrome
3. To run all tests using webKit: npx playwright test --config=sessions.config.js --project=webkit
4. To run all tests using firefox: npx playwright test --config=sessions.config.js --project=firefox

5. To run by class name: npx playwright test tests/cnx-chat/basic-interaction-assistant.test.js --config=sessions.config.js --project=Chrome

6. To run by class name: npx playwright test tests/cnx-chat/yourtest.test.js --config=sessions.config.js --project=Chrome

Running test with UI mode:
Use the following command to run group with sessions, and group without sessions:
npx playwright test --config=sessions.config.js --ui

Run all tests including the ones without any global setup:
npm run test:all

Running all tests using workers and generate html report:
CNXGPT_Automation % npx playwright test tests/cnx-chat/ --config=sessions.config.js --project=chrome --reporter=html --workers=2

# Running test passing envitonment var

To run the tests locally for a specific environment, create an .env file, and copy/paste the content from the .env.example file.
Uncomment the urls you want to use.

# Project Structure (Design pattern: Component-Based Page Object Model)

├── tests
│ ├── cnx-chat
│ │ ├── login.spec.js
│ │ └── anyOther.spec.js
│ ├── admin-center
│ │ └── yourtest.test.js
│ └── ... // other test files
├── components
├── header
├── prompt
├── left-menu
├── right-menu
├── pages
│ ├── login.page.js
│ └── otherpage.page.js
└── utils
├── helper.js
├── Assertions.js
└── ... // other utility files
├── sessions.config.js
├── global-setup.js

# Compile project

The following command line will compile project and also inspect code:
npx eslint . --ignore-pattern 'html-report/**' --ignore-pattern 'test-data/**'

# Run test by given group

npx playwright test --grep @smoke --headed --config=sessions.config.js

# Code Quality and Linting

This project uses ESLint for linting JavaScript code and Prettier for code formatting. You can run the following scripts to check for issues and format the code:

- Scripts
  Lint: Run the linter to check for issues in the code and format it using Prettier..
  `npm run lint`

Lint and Fix: Run the linter and automatically fix issues and format code where possible.
`npm run lint:fix`

- Ignored Folders
  The following folders are ignored by ESLint:
  `test-data/`
  `html-report/`
  `sessions/`
  `test-results/`

# Git Hooks

This project uses **Husky** and **lint-staged** to maintain code quality.

## Setup

1. **Install Dependencies**  
   Make sure you have all the required dependencies.
2. **Make Pre-Commit Hooks Executable**  
   Run the following command based on your operating system:
   - **macOS:**
     ```bash
     chmod +x .husky/pre-commit
     ```
   - **Windows:**
     ```bash
     icacls ".husky\*" /grant $($USERNAME):F /T
     ```

## How It Works

Whenever you try to commit changes, Husky will run `lint-staged` to check and format your files. If there are any issues, the commit will be blocked until you fix them.

- If you really want to skip the checking and know what you are doing, you can skip the verify process
  ```bash
   git commit -m "Your commit message" --no-verify
  ```

# Documenting Playwright Methods

Use JSDoc comments to provide details about your methods.

This framework simplifies the process of managing browser state and performing complex interactions, allowing you to focus on writing and maintaining your test cases.

For more details, refer to the documentation provided within this repository.

# Generate code coverage
This script processes test files in a specified directory and extracts feature tags (@feature) and test names. It counts the number of tests associated with each feature and generates an HTML report displaying the results. 
The script supports recursive processing of subdirectories and handles files with the .test.js extension.

The report includes:
1. Feature name
2. Number of associated tests
3. List of test names

Execute the following command line to generate html report:
node test-coverage.js @cnxchatSmoke
node test-coverage.js @adminCenterSmoke
node test-coverage.js @productionSmoke

The Grouped Report will be saved in saved as ./feature-grouped-report.html

# Test tags
1. @cnxchatRegression
2. @adminCenterRegression
3. @adminCenterSmoke
4. @cnxchatSmoke
5. @productionSmoke