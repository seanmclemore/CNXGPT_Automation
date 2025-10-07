# Playwright Testing Framework

This framework is designed for end-to-end testing using Playwright with JavaScript. It provides a robust setup for automated browser interactions and state management.

# Key Features:

1. Global Setup: Utilizes a global setup script to handle authentication and browser context creation. If the authentication state is not found, it performs a login using credentials stored in a separate JSON file. The global setup will create 1 session for each browser.
2. Configurable: Easily configurable with a separate configuration file and user credentials for flexible management of testing environments.
3. State Management: Stores and reuses browser state between test runs to save time and improve efficiency.
4. Design pattern: Component-Based Page Object Model

# Setup:

1. Intall Node.js latest version, then run: npm install
2. Install Dependencies: Ensure you have all necessary packages installed using: npx playwright install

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
CNXGPT_Automation % npx playwright test tests/cnx-chat/ --config=playwright.config.js --project=chrome --reporter=html --workers=2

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
│ ├── api
│ │ ├── assistants
│ │ │ └── list-assistants.test.js
│ └── ... // other test files
├── api-clients
│ ├── assistant.client.js
│ ├── base.client.js
│ └── endpoints.js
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

npx playwright test --grep @cnxchatSmoke --headed --config=playwright.config.js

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
6. @API

# Run smoke tests:
npx playwright test --grep @cnxchatSmoke --headed --config=playwright.config.js --project=chrome --workers=1
npx playwright test --grep @adminCenterSmoke --headed --config=playwright.config.js --project=chrome --workers=1


# API Testing Framework

The framework includes a robust API testing infrastructure built on top of Playwright's API testing capabilities, with advanced features for request/response handling and validation.

## Key Features:

1. **Base API Client**: A reusable base client that handles common API operations and authentication
2. **Client Architecture**: Modular client structure for different API endpoints (e.g., Assistants API)
3. **Request Interceptors**: Customizable middleware for request modification and logging
4. **Response Transformers**: Pipeline for response processing and transformation
5. **Schema Validation**: JSON Schema validation using Ajv
6. **Retry Mechanism**: Built-in retry logic for failed requests

## Architecture Components:

### 1. Request Interceptors
- Middleware system for modifying and logging HTTP requests
- Chain multiple interceptors for complex request processing
- Built-in logging interceptor for debugging
- Usage example:
```javascript
const client = new BaseApiClient();
client.requestInterceptor.use(async (config) => {
  // Add custom headers
  config.headers['custom-header'] = 'value';
  return config;
});
```

### 2. Response Transformers
- Pipeline for processing API responses
- Transform response data before returning to the caller
- Built-in JSON transformer for automatic parsing
- Usage example:
```javascript
const client = new BaseApiClient();
client.responseTransformer.use(async (response) => {
  // Custom response transformation
  if (response.headers()['content-type']?.includes('application/json')) {
    response.transformedData = await response.json();
  }
  return response;
});
```

### 3. Schema Validation
- JSON Schema validation using Ajv
- Pre-defined schemas for API responses
- Automatic validation in API clients
- Usage example:
```javascript
const client = new BaseApiClient();
const response = await client.getAssistant(id);
client.validateSchema(response.data, assistantSchema);
```

## API Client Structure:

1. **Base Client**
   - Handles common HTTP operations
   - Manages authentication headers
   - Implements retry mechanism
   - Integrates interceptors and transformers

2. **Specialized Clients**
   - Assistant Client for managing AI assistants
   - Endpoints configuration for API routes
   - Custom response handling for specific endpoints
   - Schema validation integration

## Running API Tests:

1. Run all API tests:
```bash
npx playwright test tests/api/ --config=playwright.config.js
```

2. Run specific API test suite:
```bash
npx playwright test --grep tests/api/assistants/chat-assistant.test.js --config=playwright.config.js
```

node --trace-deprecation tests/api/assistants/chat-assistant.test.js

3. Run with tags:
```bash
npx playwright test --grep @API --config=sessions.config.js
```

## Code References:
- Base API Client: 
```javascript:api-clients/base.client.js
startLine: 1
endLine: 122
```
- Request Interceptor: 
```javascript:utils/request-interceptor.js
startLine: 1
endLine: 25
```
- Response Transformer: 
```javascript:utils/response-transformer.js
startLine: 1
endLine: 26
```
- Schema Validation: 
```javascript:schemas/assistant.schema.js
startLine: 1
endLine: 24
```

The API framework is designed to work seamlessly with the existing UI testing infrastructure while providing specialized tools and patterns for API testing, request/response handling, and data validation.

# Performance Testing with k6
This repository contains performance tests for the application using k6.

# Configuring the performance framework
1. Verify the K6 version executing: which k6
2. Install K6:  brew install k6

# Running the Performance Test Locally
To execute a performance test locally, use the following command:
k6 run --env environment=qa --env scenario=loadTest --env DEBUG_MODE=true performance-test/scripts/balance.pt.js

Examples:
AI_USER='<your-updated-AI_USER>' \
ASLBSA='<your-updated-ASLBSA>' \
ASLBSACORS='<your-updated-ASLBSACORS>' \
ACCESS_TOKEN='<your-updated-ACCESS_TOKEN>' \
REFRESH_TOKEN='<your-updated-REFRESH_TOKEN>' \
k6 run \
--env ENVIRONMENT=https://qa-01-employee.ixplatform.ai/ \
--env scenario=stressTest \
--env DEBUG_MODE=false \
--env VUS=100 \
cnxgpt-performance-test/scripts/list-assistants.pt.js


# Stress test
AI_USER='x+TzCciB+BRbiV6N9IiRw+|2025-05-12T15:25:39.820Z' \
ASLBSA='000360a3e7b1c1a856c23fe082a5194d46e3ca1f3d3e7f9908257f2cb47355cda882' \
ASLBSACORS='000360a3e7b1c1a856c23fe082a5194d46e3ca1f3d3e7f9908257f2cb47355cda882' \
ACCESS_TOKEN='eyJhbGciOiJSUzI1NiIsImtpZCI6IkhqM1JfSjZLdmJGZDEwel9MaUJWdnJjblZmQzctVFBoY0lmM1N3SURTUjAiLCJ0eXAiOiJKV1QifQ....' \
REFRESH_TOKEN='eyJraWQiOiJRVUFwZW5SN1NuM3lPdHdCZTBnMlBpaXl6c3Z4ZEpBT3phMERVT3ZmYmtVIiwidmVyIjoiMS4wIiwiemlwIjoiRGVmbGF0ZSIsInNlciI6IjEuMCJ9....' \
k6 run \
--env ENVIRONMENT=https://qa-01-employee.ixplatform.ai/ \
--env scenario=stressTest \
--env DEBUG_MODE=false \
--env VUS=100 \
cnxgpt-performance-test/scripts/list-assistants.pt.js

# Command Breakdown
k6 run: Executes the k6 test script.
--env environment=qa: Specifies the test environment (e.g., qa, staging, prod).
--env scenario=loadTest: Defines the test scenario (e.g., loadTest, stressTest).
--env DEBUG_MODE=true: Enables debug logging for detailed test execution logs.
performance-test/scripts/balance.pt.js: The test script being executed.

# Environment Variables

environment:Specifies the target environment for the test (qa, staging, prod).
scenario:Defines the type of performance test to run (loadTest, stressTest, etc.).
DEBUG_MODE:	If set to true, enables debug logging for detailed request/response logs.

# Test Scenarios
The available test scenarios are defined in load-test-scenarios.js. Modify the scenario variable to run different performance tests.

# Logging
If DEBUG_MODE=true, additional logs, including response times, status codes, and response bodies, will be printed.
Errors (e.g., 400, 401, 403, 404, 500) will be logged using console.error(), while successful 200 OK responses will be logged using console.log().

# Running the Browser-based Performance Test Locally
 k6 run admin-center-performance-test/scripts/teams-assistants-navigation-test.js \
--env ADMIN_URL=https://admincenter.qa-01-employee.ixplatform.ai/ \
--env email=user23@example.com \
--env password=Password123 --env vus=1 --env iterations=1

# K6 Browser recomended configuration
recommended setups might be:
VUs	Iterations per VU	Total Iterations	Use Case
1	 30-50	             30-50	            Quick functional smoke tests
3	 15-30	             45-90	            Medium load, stability check
5	 10-20	             50-100	            Higher load, but still safe

# Database Stored Procedure Tests

This project contains **Playwright tests** that validate data returned from **Azure SQL Database stored procedures**.  
The tests authenticate with **Azure Active Directory** using `DefaultAzureCredential` and an `az login` session.

## Prerequisites

- [Node.js](https://nodejs.org/) (v16 or later)
- [Playwright](https://playwright.dev/) (`npm install @playwright/test`)
- [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli)


## Azure Authentication

Before running tests, authenticate with Azure:
az login --tenant <your-tenant-id>

## Running SP tests
npx playwright test tests/admin-app/SP/getTeamOwnerCount.test.js

## Project structure
.
├── StoredProcedures/
│   ├── connectionString.js   # Handles Azure SQL connection with AAD token
│   └── SpCalls.js            # Functions to call stored procedures
├── tests/
    └── admin-app/
        └── SP/
            └── getTeamOwnerCount.test.js   # Example test for spGetTeamOwnerCounts
