import { Assertions } from "../utils/assertions";

export async function testPolicyPrivacySubscriptionLinks(page, linkText, expectedUrlEndpoint) {
  const assert = new Assertions(page);

  try {
    const pdfLink = page.locator("a", { hasText: linkText });
    await assert.assertElementVisible(pdfLink);

    const popupEvent = page.waitForEvent("popup");
    await pdfLink.click();
    const newTab = await popupEvent;

    await newTab.waitForLoadState();
    console.log("url: " + newTab.url());
    console.log("expected url: " + expectedUrlEndpoint);
    await assert.assertMatchesRegex(newTab.url(), new RegExp(expectedUrlEndpoint));
    await newTab.close();

    return true;
  } catch (error) {
    console.error(`Test failed for ${expectedUrlEndpoint}: `, error.message);
    return false;
  }
}
