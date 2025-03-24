// Generic function to validate the email based on the environment
export async function validateEmailForEnvironment(page, email, environment) {
  switch (environment) {
    case "production":
      console.log("Production environment detected.");
      if (email.includes("concentrix")) {
        console.log("prod Environment detected with 'concentrix' email. Will use session file.");
        return true;
      } else {
        console.log("Non-2FA accounts are not supported in this environment. Ending the test.");
        await page.context().browser().close();
        throw new Error("Non-2FA accounts are not supported in this environment.");
      }

    case "gpo":
      console.log("GPO Environment detected.");
      if (email.includes("concentrix")) {
        console.log("GPO Environment detected with 'concentrix' email. Closing browser.");
        await page.context().browser().close();
        throw new Error("GPO Environment detected with 'concentrix' email. Closing browser.");
      } else {
        console.log("GPO Environment detected. Using test account login.");
        return true;
      }

    case "gpoDemo":
      console.log("GPO Demo Environment detected.");
      if (email.includes("concentrix")) {
        console.log("Demo environment, 2FA accounts are not supported in this environment. Ending the test.");
        await page.context().browser().close();
        throw new Error("2FA accounts are not supported in this environment.");
      } else {
        return true;
      }

    default:
      console.log("Unknown environment detected. Using default login flow.");
      return true;
  }
}
