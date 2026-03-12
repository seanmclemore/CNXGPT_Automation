import { readFileSync } from "fs";
import { resolve } from "path";

/**
 * Parses a TypeScript language file and extracts translation key-value pairs.
 * Handles both single-quoted and double-quoted values, including escaped quotes.
 *
 * @param {string} langCode - Language code (e.g., "fr-FR")
 * @param {string} basePath - Path to the directory containing language .ts files
 * @returns {Map<string, string>} Map of translation keys to their values
 */
export function parseTranslationFile(langCode, basePath) {
  if (!basePath) {
    throw new Error("basePath is required — pass the path to the translations/languages directory.");
  }
  const filePath = resolve(basePath, `${langCode}.ts`);
  const content = readFileSync(filePath, "utf-8");
  const translations = new Map();

  // Match patterns like:  com_ui_new_chat: 'Nouvelle conversation',
  //                       com_ui_new_chat: "Nouvelle conversation",
  const singleQuoteRegex = /(\w+):\s*'((?:[^'\\]|\\.)*)'/g;
  const doubleQuoteRegex = /(\w+):\s*"((?:[^"\\]|\\.)*)"/g;

  let match;
  while ((match = singleQuoteRegex.exec(content)) !== null) {
    if (!translations.has(match[1])) {
      translations.set(match[1], match[2]);
    }
  }
  while ((match = doubleQuoteRegex.exec(content)) !== null) {
    if (!translations.has(match[1])) {
      translations.set(match[1], match[2]);
    }
  }

  return translations;
}
