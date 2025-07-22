/**
 * Parses streamed chat response data and extracts individual message objects.
 * @param {string} chatData - The raw response string from the chat stream, each line starting with "data: ".
 * @returns {Object[]} An array of parsed JSON message objects.
 */
function parseEvents(chatData) {
  console.log("enterparseevents --", chatData);
  const lines = chatData.split("\n");
  console.log("the lines of chatData --- ", lines);
  const messages = [];

  for (const line of lines) {
    if (line.startsWith("data: ")) {
      try {
        const json = JSON.parse(line.slice(6)); // remove "data: "
        messages.push(json);
      } catch (err) {
        console.log(err);
      }
    }
  }
  return messages;
}

/**
 * Finds the first message object that contains the specified keyword in its text.
 * @param {string} chatData - Raw chat data to be parsed.
 * @param {string} keyword - Keyword to search in the response text.
 * @returns {Object|undefined} The matching message object, or undefined if none found.
 */
export function findMessageContaining(chatData, keyword) {
  const messages = parseEvents(chatData);
  console.log("after parsing --", messages);
  return messages.find((msg) => msg.text && msg.text.toLowerCase().includes(keyword.toLowerCase()));
}

/**
 * Searches for a keyword in specific properties of the first message in the message array.
 * @param {{ messages: Object[] }} messageData - Object containing an array of message objects.
 * @param {string} keyword - Keyword to search for.
 * @param {string[]} keysToSearch - List of message keys to check for the keyword.
 * @returns {Object|null} The first message object that matches the keyword, or null if none found.
 */
export function findMessageArrayContaining(messageData, keyword, keysToSearch) {
  // Ensure the input data is an array and is not empty
  if (Array.isArray(messageData.messages) && messageData.messages.length > 0) {
    const firstMessage = messageData.messages[0]; // Access the first message
    console.log("what is the first message?", firstMessage);

    for (const key of keysToSearch) {
      const value = firstMessage[key];
      console.log("what value extracted from key", key, "?", value); // Log the extracted value

      // Check for keyword in the specified value
      if (typeof value === "string" && value.toLowerCase().includes(keyword.toLowerCase())) {
        console.log("Keyword found in value:", value);
        return firstMessage;
      }
    }
  }
  console.warn("No data found matching the filter criteria");
  return null;
}

/**
 * Searches for a non-empty string message ID from the first message object using specific keys.
 * @param {{ messages: Object[] }} messageData - Object containing an array of message objects.
 * @param {string[]} MessIdToSearch - Keys likely to contain the message ID.
 * @returns {string|null} The message ID string if found and valid, or null otherwise.
 */
export function findMessageIDInArray(messageData, MessIdToSearch) {
  console.log("MessIdToSearch:", MessIdToSearch);

  // Ensure the input data is an array and is not empty
  if (Array.isArray(messageData.messages) && messageData.messages.length > 0) {
    const firstMessage = messageData.messages[0]; // Access the first message
    console.log("What is the first message?", firstMessage);

    for (const key of MessIdToSearch) {
      const value = firstMessage[key];
      console.log("What value extracted from key", key, "?", value);
      // Validate and return the messageId if it exists
      if (typeof value === "string" && value.trim().length > 0) {
        console.log("Valid messageId found:", value);
        return value; // Return the messageId
      }
    }
  }
  console.warn("No valid messageId found in the first message");
  return null;
}
