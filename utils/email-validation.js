/**
 * Validates the email based on environment profile flags.
 * Closes browser and throws an error if validation fails.
 *
 * @param {import('playwright').Page} page
 * @param {string} email - The login email
 * @param {object} profile - The environment profile (from environmentProfiles)
 * @returns {Promise<boolean>} true if valid, otherwise throws
 * @author Sean McLemore
 */
export async function validateEmailByProfile(page, email, profile) {
  const isConcentrix = email.includes("concentrix");
  const browser = page.context().browser();
  console.log(`[validateEmailByProfile] Email: ${email}`);
  console.log(`[validateEmailByProfile] Profile:`, profile);

  if (profile.rejectsCorporateEmail && isConcentrix) {
    console.log("Concentrix emails are not supported in this environment.");
    try {
      await browser.close();
    } catch (error) {
      console.log(error);
    }
    throw new Error("Concentrix emails are not supported in this environment.");
  }

  console.log("Email passed validation for environment.");
  return true;
}
