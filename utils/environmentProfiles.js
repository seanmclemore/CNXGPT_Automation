export const environmentProfiles = {
  // LOCAL DOCKER
  localhost: {
    name: "LOCAL_DOCKER",
    usesSession: true,
    hasSignInButton: true,
    rejectsCorporateEmail: false,
  },

  // EMPLOYEE PROD
  "employee.ixhello.com": {
    name: "EMPLOYEE_PROD", // Friendly environment name for logging/debugging
    usesSession: true, // Use saved session file (skip login), needs additional research, to see if this validation is required for all envs
    hasSignInButton: false, // Sign-in button not present (auto-login)
    rejectsCorporateEmail: false, // Corporate emails (e.g., concentrix) allowed
  },

  // EU PROD
  "eu.employee.ixhello.com": {
    name: "EU_PROD",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  "eu.admincenter.employee.ixhello.com": {
    name: "EU_PROD_ADMIN",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // CNX PROD
  "ixhello.com": {
    name: "CNX_PROD",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // ADMIN CENTER PROD
  "admincenter.ixhello.com": {
    name: "CNX_PROD_ADMIN",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // CNX INTERNAL PROD / TESTING
  "sidekick-prod-cnx-cnxgpt-app.azurewebsites.net": {
    name: "INTERNAL_PROD_TEST",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // CNXGPT GPO QA
  "qa-01-employee.ixplatform.ai": {
    name: "GPO_QA",
    usesSession: false, // Do not use saved session file, perform login every time
    hasSignInButton: true, // Sign-in button must be clicked to login
    rejectsCorporateEmail: true, // Corporate emails are rejected here (must use other emails)
  },

  // ADMIN CENTER GPO QA
  "admincenter.qa-01-employee.ixplatform.ai": {
    name: "GPO_QA_ADMIN",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: true,
  },

  // CNXGPT GPO QA2
  "qa-02-employee.ixplatform.ai": {
    name: "GPO_QA",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: true,
  },

  // ADMIN CENTER GPO QA2
  "admincenter.qa-02-employee.ixplatform.ai": {
    name: "GPO_QA_ADMIN",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: false,
  },

  // CNXGPT GPO DEV1
  "dev-01-employee.ixplatform.ai": {
    name: "GPO_DEV1",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: true,
  },

  // ADMIN CENTER GPO DEV1
  "admincenter.dev-01-employee.ixplatform.ai": {
    name: "GPO_DEV1_ADMIN",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: true,
  },

  // CNXGPT GPO DEV2
  "dev-02-employee.ixplatform.ai": {
    name: "GPO_DEV1",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: true,
  },

  // ADMIN CENTER GPO DEV2
  "admincenter.dev-02-employee.ixplatform.ai": {
    name: "GPO_DEV1_ADMIN",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: true,
  },

  // GPO DEMO STAGING
  "business.stg.ixhello.com": {
    name: "GPO_DEMO",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: true,
  },

  // GPO DEMO_STG
  "admincenter.business.stg.ixhello.com": {
    name: "GPO_DEMO_ADMIN",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // CNXGPT GPO QA
  "business-02.qa.homunculicious.com": {
    name: "INTERNAL_QA",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: true,
  },

  // ADMIN CENTER GPO QA
  "admincenter-02.qa.homunculicious.com": {
    name: "INTERNAL_QA_ADMIN",
    usesSession: false,
    hasSignInButton: true,
    rejectsCorporateEmail: true,
  },

  // CNXCHAT EXTERNAL EMPLOYEE
  "cnx.employee.homunculicious.com": {
    name: "EXTERNAL_EMPLOYEE",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // ADMIN CENTER EXTERNAL EMPLOYEE
  "cnx.admincenter.employee.homunculicious.com": {
    name: "EXTERNAL_ADMIN",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // PROD-01 STAGING
  "prod-01-staging-employee.ixplatform.ai": {
    name: "PROD_01_STAGING",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // ADMIN CENTER PROD-01 STAGING
  "admincenter.prod-01-staging-employee.ixplatform.ai": {
    name: "PROD_01_STAGING_ADMIN",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // PROD-02 STAGING
  "prod-02-staging-employee.ixplatform.ai": {
    name: "PROD_02_STAGING",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // ADMIN CENTER PROD-02 STAGING
  "admincenter.prod-02-staging-employee.ixplatform.ai": {
    name: "PROD_02_STAGING_ADMIN",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // PROD-CNX STAGING
  "prod-cnx-staging-employee.ixplatform.ai": {
    name: "PROD_CNX_STAGING",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // ADMIN CENTER PROD-CNX STAGING
  "admincenter.prod-cnx-staging-employee.ixplatform.ai": {
    name: "PROD_CNX_STAGING_ADMIN",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },

  // VOICEWORX
  "us-west-2.sbx.customer.homunculicious.com": {
    name: "VOICEWORX_QA",
    usesSession: true,
    hasSignInButton: false,
    rejectsCorporateEmail: false,
  },
};
