import * as dotenv from "dotenv";
dotenv.config();
export const URLs = {
  // SmartReply (QA) Environments
  SMART_REPLY_QA: "https://cnxgpt-qa.azurewebsites.net",
  ADMIN_QA: "https://cnxchatadmincenter-qa.azurewebsites.net",

  // GPO QA Environments
  GPO_QA: "https://qa-01-employee.ixplatform.ai",
  ADMIN_GPO_QA: "https://admincenter.qa-01-employee.ixplatform.ai",

  //GPO DEV environments
  CNXCHAT_GPO_DEV: "https://business.dev.homunculicious.com",
  CNXCHAT_GPO_DEV2: "https://business-02.dev.homunculicious.com",

  // Staging Environments
  CNXCHAT_STAGING: "https://hello-staging.ixplatform.ai",
  ADMIN_STAGING: "https://cnxgptadmincenter-staging.azurewebsites.net",

  // GPO Demo Staging Environments
  CNXCHAT_GPO_DEMO_STAGING: "https://business.stg.ixhello.com",
  ADMIN_GPO_DEMO_STAGING: "https://admincenter.business.stg.ixhello.com",

  // GPO Prod Environment (Employee)
  CNXCHAT_GPO_PROD: "https://business.ixhello.com",
  ADMIN_GPO_PROD: "https://admincenter.business.ixhello.com",

  // New Prod Environment (Employee)
  CNXCHAT_EMPLOYEE_PROD: "https://employee.ixhello.com",
  ADMIN_EMPLOYEE_PROD: "https://admincenter.employee.ixhello.com",

  // Internal Prod Environments
  CNXCHAT_INTERNAL_PROD: "https://business-02.qa.homunculicious.com",
  ADMIN_INTERNAL_PROD: "https://admincenter-02.qa.homunculicious.com",

  // EU Environments
  CNXCHAT_EU_PROD: "https://eu.employee.ixhello.com",
  ADMIN_EU_PROD: "https://eu.admincenter.employee.ixhello.com",

  // Other environments
  VOICEWORX: "https://portaltest.voiceworx.ai",
};

// Check if it's the SmartReply (QA) environment
export function isSmartReplyEnv() {
  return process.env.CNXCHAT_URL === URLs.SMART_REPLY_QA || process.env.ADMIN_URL === URLs.ADMIN_QA;
}

// Check if it's the GPO Demo environment
export function isGpoDemoEnvironment() {
  return (
    process.env.CNXCHAT_URL === URLs.CNXCHAT_GPO_DEMO_STAGING || process.env.ADMIN_URL === URLs.ADMIN_GPO_DEMO_STAGING
  );
}

// Check if it's the GPO QA environment
export function isGpoQaEnvironment() {
  console.log(
    "Is GPO QA envs:",
    process.env.CNXCHAT_URL === URLs.GPO_QA || process.env.ADMIN_URL === URLs.ADMIN_GPO_QA
  );
  return process.env.CNXCHAT_URL === URLs.GPO_QA || process.env.ADMIN_URL === URLs.ADMIN_GPO_QA;
}

// Check if it's the GPO QA environment
export function isGpoDevEnvironment() {
  return process.env.CNXCHAT_URL === URLs.CNXCHAT_GPO_DEV || process.env.CNXCHAT_URL === URLs.CNXCHAT_GPO_DEV2;
}

// Check if it's the GPO QA environment
export function isGpoProdEnvironment() {
  return process.env.CNXCHAT_URL === URLs.CNXCHAT_GPO_PROD || process.env.ADMIN_URL === URLs.ADMIN_GPO_PROD;
}

// Check if it's the Staging environment
export function isStagingEnvironment() {
  return process.env.CNXCHAT_URL === URLs.CNXCHAT_STAGING || process.env.ADMIN_URL === URLs.ADMIN_STAGING;
}

// Check if it's the Employee Prod environment
export function isEmployeeProdEnvironment() {
  return process.env.CNXCHAT_URL === URLs.CNXCHAT_EMPLOYEE_PROD || process.env.ADMIN_URL === URLs.ADMIN_EMPLOYEE_PROD;
}

export function isInternalProdEnvironment() {
  console.log(
    "Is internal envs:",
    process.env.CNXCHAT_URL === URLs.CNXCHAT_INTERNAL_PROD || process.env.ADMIN_URL === URLs.ADMIN_INTERNAL_PROD
  );
  return process.env.CNXCHAT_URL === URLs.CNXCHAT_INTERNAL_PROD || process.env.ADMIN_URL === URLs.ADMIN_INTERNAL_PROD;
}

export function isEUProdEnvironment() {
  return process.env.CNXCHAT_URL === URLs.CNXCHAT_EU_PROD || process.env.ADMIN_URL === URLs.ADMIN_EU_PROD;
}
// Check if it's any GPO environment (QA, Prod, dev or the new prod env)
export function isGpoEnvironment() {
  return isGpoQaEnvironment() || isGpoDevEnvironment() || isGpoProdEnvironment();
}

// Determine if session files should be skipped
export function shouldSkipSessionFile() {
  return isGpoQaEnvironment() || isGpoDemoEnvironment() || isInternalProdEnvironment();
}
