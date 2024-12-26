import path from "path";
import sharp from "sharp";
import Tesseract from "tesseract.js";

/**
 * Extracts text from a PDF page using OCR.
 *
 * This function takes a screenshot of the given page (which should be a page containing a PDF),
 * and then performs Optical Character Recognition (OCR) on the screenshot to extract the text.
 * The text is then returned for further analysis or validation.
 *
 * @param {import('@playwright/test').Page} page - The Playwright Page object that represents the page containing the PDF.
 *
 * @returns {Promise<string>} - A promise that resolves to the extracted text from the PDF page.
 *
 * @throws {Error} - Throws an error if OCR fails or if the screenshot cannot be captured.
 *
 * @author Sean McLemore
 */

export async function extractTextFromPdfUsingOCR(page) {
  try {
    await page.waitForSelector("embed[src]", { timeout: 10000 });
    await page.waitForTimeout(3000); // Ensure content is fully loaded before capturing screenshot

    await page.setViewportSize({ width: 1280, height: 2000 });

    const screenshotPath = path.join(__dirname, `pdfScreenshot.png`);
    const screenshotBuffer = await page.screenshot({
      path: screenshotPath,
      fullPage: true,
      captureBeyondViewport: true,
    });

    console.log("Screenshot captured:", screenshotPath);

    const image = await sharp(screenshotBuffer);
    const metadata = await image.metadata();
    console.log("Screenshot metadata:", metadata);

    const enhancedImageBuffer = await sharp(screenshotBuffer)
      .resize({ width: 2400 })
      .grayscale()
      .normalize()
      .toBuffer();

    const {
      data: { text },
      status,
    } = await Tesseract.recognize(enhancedImageBuffer, "eng", {
      logger: (m) => console.log(m), // Log OCR progress
      tessedit_char_whitelist: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789", // Whitelist allowed characters
    });

    console.log("OCR Status:", status);
    console.log("OCR text extracted:", text);

    return text;
  } catch (error) {
    console.error("OCR failed:", error);
    throw new Error(`OCR failed: ${error.message}`);
  }
}
