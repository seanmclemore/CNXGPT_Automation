//@ts-check
/**
 * Utility for extracting plain text from .docx files.
 * Used by E2E tests to verify translated document content after download.
 */
import mammoth from "mammoth";

/**
 * Extracts plain text from a .docx file.
 * @param {string} filePath - Absolute path to the .docx file.
 * @returns {Promise<string>} The extracted text content.
 */
export async function extractTextFromDocx(filePath) {
  const result = await mammoth.extractRawText({ path: filePath });
  return result.value;
}
