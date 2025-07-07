const { expect } = require("@playwright/test");

/**
 * @param {Playwright.Page | null} page
 */
export class Assertions {
  constructor(page = null) {
    this.page = page;
    this.softErrors = [];
  }

  /**
   * Asserts that an element is visible on the page.
   *
   * @param {Locator} locator - The Playwright Locator object for the element.
   * @param {number} [timeout=30000] - The maximum time to wait for the visibility assertion (in milliseconds).
   * @throws {Error} Throws an error if the element is not visible within the specified timeout.
   * @author Sean Mclemore
   */
  async assertElementVisible(locator, timeout = 30000) {
    try {
      await expect(locator).toBeVisible({ timeout });
      console.log(`Element with locator ${locator} is visible`);
    } catch (error) {
      console.error(
        `Assertion failed for element with locator ${locator}. Expected to be visible. Error: ${error.message}`
      );
      throw error;
    }
  }

  /**
   * Asserts that an element is not visible on the page.
   *
   * @param {Locator} locator - The Playwright Locator object for the element.
   * @param {number} [timeout=30000] - The maximum time to wait for the visibility assertion (in milliseconds).
   * @throws {Error} Throws an error if the element is visible within the specified timeout.
   * @author Sean Mclemore
   */
  async assertElementNotVisible(locator, timeout = 30000) {
    try {
      await expect(locator).toBeHidden({ timeout });
      console.log(`Element with locator ${locator} is not visible`);
    } catch (error) {
      console.error(`Assertion failed for element with locator ${locator}. Error: ${error.message}`);
      throw error;
    }
  }

  /**
   * Asserts that an element contains the specified text.
   *
   * @param {Locator} locator - The Playwright Locator object for the element.
   * @param {string} text - The text or regex pattern that should be contained within the element's text.
   * @param {number} [timeout=30000] - The maximum time to wait for the text assertion (in milliseconds).
   * @throws {Error} Throws an error if the element's text does not contain the specified text or pattern.
   * @author Sean Mclemore
   */
  async assertElementContainsText(locator, text, timeout = 30000) {
    try {
      await expect(locator).toContainText(text, { timeout });
      console.log(`Element with locator ${locator} contains the expected text "${text}"`);
    } catch (error) {
      console.error(
        `Assertion failed for element with locator ${locator}. Expected text: "${text}". Error: ${error.message}`
      );
      throw error;
    }
  }

  //
  /**
   * Assert that an element's text matches a regular expression
   *
   * @param {Locator} locator - The Playwright Locator object for the element.
   * @param {string} text - The expected text pattern that the element's text should match.
   * @param {number} [timeout=30000] - The maximum time to wait for the text assertion (in milliseconds).
   * @throws {Error} Throws an error if the element's text does not match the expected value or pattern.
   * @author Sean Mclemore
   */
  async assertElementTextMatches(locator, text, timeout = 30000) {
    try {
      await expect(locator).toHaveText(text, { timeout });
      console.log(`Element with locator ${locator} text matches "${text}"`);
    } catch (error) {
      console.error(
        `Assertion failed for element with locator ${locator}. Expected text to match "${text}". Error: ${error.message}`
      );
      throw error;
    }
  }

  /**
   * Asserts that an element has a specific attribute with a given value.
   *
   * @param {Locator} locator - The Playwright Locator object for the element.
   * @param {string} attribute - The name of the attribute to check.
   * @param {string} value - The expected value of the attribute.
   * @param {number} [timeout=30000] - The maximum time to wait for the assertion (in milliseconds).
   * @throws {Error} Throws an error if the assertion fails or if the attribute cannot be retrieved.
   * @author Sean Mclemore
   */
  async assertElementAttribute(locator, attribute, value, timeout = 30000) {
    try {
      await locator.waitFor({ state: "visible", timeout });

      const actualValue = await locator.getAttribute(attribute);

      expect(actualValue).toBe(value);
      console.log(`Element with locator ${locator} has attribute "${attribute}" with value "${value}"`);
    } catch (error) {
      console.error(
        `Assertion failed for element with locator ${locator}. Expected attribute "${attribute}" to be "${value}". Error: ${error.message}`
      );
      throw error;
    }
  }

  /**
   * Asserts that the page title matches the expected value.
   *
   * @param {string} expectedTitle - The expected title of the page.
   * @param {number} [timeout=30000] - The maximum time to wait for the title assertion (in milliseconds).
   * @throws {Error} Throws an error if the page title does not match the expected title.
   * @author Sean Mclemore
   */
  async assertPageTitle(expectedTitle) {
    try {
      await expect(this.page.title()).resolves.toBe(expectedTitle);
      console.log(`Page title is "${expectedTitle}"`);
    } catch (error) {
      console.error(`Assertion failed. Expected page title to be "${expectedTitle}". Error: ${error.message}`);
      throw error; // Re-throw the error to ensure the test fails
    }
  }

  /**
   * Asserts that an input field contains the specified value.
   *
   * @param {string} selector - The selector of the input field to check.
   * @param {string} expectedValue - The expected value of the input field.
   * @param {number} [timeout=30000] - The maximum time to wait for the input value assertion (in milliseconds).
   * @throws {Error} Throws an error if the input field's value does not match the expected value.
   * @author Sean Mclemore
   */
  async assertInputValue(locator, expectedValue) {
    try {
      //const value = await this.page.locator(selector).inputValue();
      const value = await locator.inputValue();
      expect(value.trim()).toBe(expectedValue.trim());
      console.log(`Input field with selector ${locator} contains value "${expectedValue}"`);
    } catch (error) {
      console.error(
        `Assertion failed for input field with selector ${locator}. Expected value "${expectedValue}". Error: ${error.message}`
      );
      throw error; // Re-throw the error to ensure the test fails
    }
  }

  /**
   * Asserts that a condition is true using expect.
   * @param {boolean} condition - The condition to be checked.
   * @param {string} [message='Assertion failed.'] - The message to display if the assertion fails.
   * @throws {Error} - Throws an error if the condition is false.
   * @author Sean Mclemore
   */
  async assertTrue(condition, message = "Assertion failed.") {
    try {
      expect(condition).toBe(true); // Use expect to check if the condition is true
      console.log("Assertion passed: The condition is true.");
    } catch (error) {
      console.error(message);
      console.error(error);
      throw new Error(message); // Re-throw the error with a custom message
    }
  }

  /**
   * Assert that the actual text content contains the expected substring
   * @param {boolean} expectedValue - The expectedValue to be checked.
   * * @param {boolean} actualValue - The actualValue to be checked.
   * @param {string} [message='Assertion failed.'] - The message to display if the assertion fails.
   * @throws {Error} - Throws an error if the condition is false.
   */
  async assertTextToContain(actualTextContent, expectedSubstring, message = "Assertion failed.") {
    try {
      expect(actualTextContent).toContain(expectedSubstring);
      console.log("Assertion passed: The condition is true.");
    } catch (error) {
      console.error(message);
      console.error(error + " Expected: " + actualTextContent + "does not contain Actual: " + expectedSubstring);
      throw new Error(message);
    }
  }

  /**
   * Asserts that a value is equals using expect.
   * @param {boolean} expectedValue - The expectedValue to be checked.
   * * @param {boolean} actualValue - The actualValue to be checked.
   * @param {string} [message='Assertion failed.'] - The message to display if the assertion fails.
   * @throws {Error} - Throws an error if the condition is false.
   * @author Sean Mclemore
   */
  async assertEquals(expectedValue, actualValue, message = "Assertion failed.") {
    try {
      expect(expectedValue).toBe(actualValue);
      console.log("Assertion passed: The condition is true.");
    } catch (error) {
      console.error(message);
      console.error(error + " Expected: " + expectedValue + "Actual: " + actualValue);
      throw new Error(message);
    }
  }

  async assertIsChecked(element, message = "Checkbox is not checked.") {
    try {
      await expect(element).toBeChecked();
      console.log("Assertion passed: Checkbox is checked.");
    } catch (error) {
      console.error(message);
      console.error(error);
      throw new Error(message);
    }
  }

  async assertIsNotChecked(element, message = "Checkbox is checked.") {
    try {
      await expect(element).not.toBeChecked;
      console.log("Assertion passed: Checkbox is not checked.");
    } catch (error) {
      console.error(message);
      console.error(error);
      throw new Error(message);
    }
  }

  async assertHasAttribute(element, attributeName, expectedValue, message = "Attribute assertion failed.") {
    try {
      expect(element).toHaveAttribute(attributeName, expectedValue);
      console.log(`Assertion passed: ${attributeName} = ${expectedValue}`);
    } catch (error) {
      console.error(`${message}`);
      console.error(`${error} Attribute: ${attributeName}, Expected: ${expectedValue}`);
      throw new Error(message);
    }
  }
  /**
   * Asserts that a given string matches a specified regular expression.
   *
   * @param {string} actualText - The string to be tested against the regex.
   * @param {RegExp} regex - The regular expression to match against the actual text.
   * @param {string} [message='Assertion failed: Text does not match the regex.'] - A custom error message to display if the assertion fails.
   *
   * @throws {Error} Throws an error with the custom message if the assertion fails.
   *
   *
   * @example
   * const customAssertions = new CustomAssertions();
   * await customAssertions.assertMatchesRegex('Some text here', /text/, 'Text does not match the expected pattern.');
   * @author Sean Mclemore
   */
  async assertMatchesRegex(actualText, regex, message = "Assertion failed: Text does not match the regex.") {
    try {
      const condition = regex.test(actualText);
      expect(condition).toBe(true);
      console.log("Assertion passed: The text matches the regex.");
    } catch (error) {
      console.error(message);
      console.error(error);
      throw new Error(message);
    }
  }

  /**
   * Asserts that a given value is truthy.
   *
   * @param {any} value - The value to be checked for truthiness.
   * @param {string} [message='Value is not truthy'] - A custom error message to display if the assertion fails.
   *
   * @throws {Error} Throws an error with the custom message if the assertion fails.
   * @author Sean Mclemore
   */
  async assertIsTruthy(value, message = "Value is not truthy") {
    try {
      expect(value).toBeTruthy();
      console.log(`Assertion passed: ${value} is truthy.`);
    } catch (error) {
      console.error(message);
      console.error(error);
      throw new Error(message);
    }
  }

  /**
* Collects errors from soft assertions.
 @param {string} message - The error message to store.
* @author Sean Mclemore
*/
  softAssert(message) {
    if (message) {
      this.softErrors.push(message); // Collect soft assertion messages
    }
  }

  /**
   * Checks and logs all soft assertion errors.
   * @author Sean Mclemore
   */
  checkErrors() {
    if (this.softErrors.length > 0) {
      console.error(`Soft Assertion Failures:\n${this.softErrors.join("\n")}`);
      throw new Error("Test failed due to soft assertion errors");
    } else {
      console.log("All assertions passed!.");
    }
  }

  /**
   * Assert that an element's actual array of text's matches expected array of text's
   *
   * @param {string} text - The expected text should match the actual text captured from UI.
   * @param {number} [timeout=30000] - The maximum time to wait for the text assertion (in milliseconds).
   * @throws {Error} Throws an error if the captured element's text does not match the expected value.
   * @author Lalitha
   */
  async assertArrayContainsAllElements(expectedArray, actualArray, timeout = 30000) {
    try {
      await expect(actualArray).toEqual(expect.arrayContaining(expectedArray), { timeout });
      console.log(`Array contains all expected elements: ${expectedArray}`);
    } catch (error) {
      console.error(
        `Assertion failed. Expected array to contain ${expectedArray}, but found ${actualArray}. Error: ${error.message}`
      );
      throw error;
    }
  }
}
