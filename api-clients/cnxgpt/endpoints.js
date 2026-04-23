/**
 * API endpoint configurations for different services
 */
const BASE_ASSISTANTS_PATH = "/api/assistants/v2";
const BASE_CONVERSATIONS_PATH = "/api/convos";
const BASE_MESSAGES_PATH = "/api/messages";
const BASE_FILES_PATH = "/api/files";
const BASE_USER_PATH = "/api/user";
const BASE_ACCESS_LEVEL_PATH = "/api/userAccess";
const BASE_LIBRARY_PATH = "/assistant-library";
const BASE_MODELS_PATH = "/api/models";
const BASE_ENDPOINTS_PATH = "/api/endpoints";
const BASE_FEEDBACK_PATH = "/api/feedback";
const BASE_MEMORY_PATH = "/api/memory";
const BASE_CONFIG_PATH = "/api/config";

export const Endpoints = {
  assistants: {
    /**
     * Base endpoint for listing assistants
     */
    list: BASE_ASSISTANTS_PATH,

    /**
     * Get endpoint for a specific assistant by ID
     * @param {string} id - Assistant ID
     * @returns {string} Endpoint URL
     */
    getById: (id) => `${BASE_ASSISTANTS_PATH}/${id}`,

    /**
     * Create endpoint for new assistants
     */
    create: BASE_ASSISTANTS_PATH,

    /**
     * Update endpoint for existing assistant
     * @param {string} id - Assistant ID
     * @returns {string} Endpoint URL
     */
    update: (id) => `${BASE_ASSISTANTS_PATH}/${id}`,

    /**
     * Delete endpoint for removing an assistant
     * @param {string} id - Assistant ID
     * @returns {string} Endpoint URL
     */
    delete: (id) => `${BASE_ASSISTANTS_PATH}/${id}`,
    action: `${BASE_ASSISTANTS_PATH}/actions`,
    tools: `${BASE_ASSISTANTS_PATH}/tools`,
    getNonRejectedTeamsForAssistantById: (id) => `${BASE_ASSISTANTS_PATH}/getNonRejectedTeamsForAssistant/${id}`,
    chat: `${BASE_ASSISTANTS_PATH}/chat`,

    /**
     * Abort an active VNext chat stream
     */
    abort: `${BASE_ASSISTANTS_PATH}/chat/abort`,
  },

  conversations: {
    //Base endpoint for listing all conversations
    list: BASE_CONVERSATIONS_PATH,
    getById: (id) => `${BASE_CONVERSATIONS_PATH}/${id}`,
    genTitle: `${BASE_CONVERSATIONS_PATH}/gen_title`,
    delete: `${BASE_CONVERSATIONS_PATH}/clear`,
  },

  /**
   * An object containing API endpoint paths for messages.
   */
  messages: {
    /**
     * Base endpoint for listing assistants
     */
    list: BASE_MESSAGES_PATH,

    /**
     * Gets the path for a specific conversation by its ID.
     * @param {string} id - The ID of the conversation.
     * @returns {string} The path to access the conversation messages.
     */
    getByConvId: (id) => `${BASE_MESSAGES_PATH}/${id}`,

    /**
     * Gets the path for a specific message within a conversation.
     * @param {string} conversationId - The ID of the conversation.
     * @param {string} messageId - The ID of the message.
     * @returns {string} The path to access the specific message.
     */
    getByConvMessId: (conversationId, messageId) => `${BASE_MESSAGES_PATH}/${conversationId}/${messageId}`,
  },

  files: {
    /**
     * Upload files endpoint
     */
    upload: BASE_FILES_PATH,
    list: `${BASE_FILES_PATH}`,
    delete: BASE_FILES_PATH,
  },
  user: {
    getUser: BASE_USER_PATH,
    pinAssistant: `${BASE_USER_PATH}/pinAssistant`,
  },
  useraccess: {
    /**
     * Base endpoint for listing user access levels
     */
    list: BASE_ACCESS_LEVEL_PATH,

    /**
     * Get access level for a specific user by ID
     * @param {string} id - User ID
     * @returns {string} Endpoint URL
     */
    getById: (id) => `${BASE_ACCESS_LEVEL_PATH}/${id}`,
  },
  assistantLibrary: {
    getAssistantLibrary: BASE_LIBRARY_PATH,
  },
  models: {
    /**
     * Base endpoint for listing models
     */
    list: BASE_MODELS_PATH,
    /**
     * Get endpoint for a specific model by ID
     * @param {string} id - Model ID
     * @returns {string} Endpoint URL
     */
    getById: (id) => `${BASE_MODELS_PATH}/${id}`,

    /**
     * Create endpoint for new models
     */
    create: BASE_MODELS_PATH,

    /**
     * Update endpoint for existing model
     * @param {string} id - Model ID
     * @returns {string} Endpoint URL
     */
    update: (id) => `${BASE_MODELS_PATH}/${id}`,

    /**
     * Delete endpoint for removing a model
     * @param {string} id - Model ID
     * @returns {string} Endpoint URL
     */
    delete: (id) => `${BASE_MODELS_PATH}/${id}`,
  },

  feedback: {
    /**
     * Create a new feedback record
     */
    create: BASE_FEEDBACK_PATH,

    /**
     * Update an existing feedback record by ID
     * @param {string} id - Feedback ID
     * @returns {string} Endpoint URL
     */
    update: (id) => `${BASE_FEEDBACK_PATH}/${id}`,

    /**
     * Retrieve feedback for a specific message
     * @param {string} messageId - Message ID
     * @returns {string} Endpoint URL
     */
    getByMessageId: (messageId) => `${BASE_FEEDBACK_PATH}/${messageId}`,

    /**
     * Delete a feedback record by ID
     * @param {string} id - Feedback ID
     * @returns {string} Endpoint URL
     */
    delete: (id) => `${BASE_FEEDBACK_PATH}/${id}`,
  },

  endpoints: {
    /**
     * Base endpoint for listing endpoints
     */
    list: BASE_ENDPOINTS_PATH,

    /**
     * Get endpoint for a specific endpoint by ID
     * @param {string} id - Endpoint ID
     * @returns {string} Endpoint URL
     */
    getById: (id) => `${BASE_ENDPOINTS_PATH}/${id}`,

    /**
     * Create endpoint for new endpoints
     */
    create: `${BASE_ENDPOINTS_PATH}`,

    /**
     * Update endpoint for existing endpoint
     * @param {string} id - Endpoint ID
     * @returns {string} Endpoint URL
     */
    update: (id) => `${BASE_ENDPOINTS_PATH}/${id}`,

    /**
     * Delete endpoint for removing an endpoint
     * @param {string} id - Endpoint ID
     * @returns {string} Endpoint URL
     */
    delete: (id) => `${BASE_ENDPOINTS_PATH}/${id}`,
  },

  config: {
    /**
     * Startup config endpoint — returns app config + build metadata (version, gitSha, buildDate)
     */
    get: BASE_CONFIG_PATH,
  },

  memory: {
    /**
     * Base endpoint for listing user memories
     */
    list: BASE_MEMORY_PATH,

    /**
     * Create endpoint for new memory facts
     */
    create: BASE_MEMORY_PATH,

    /**
     * Update endpoint for a memory fact by memoryId
     * @param {string} memoryId - Memory ID
     * @returns {string} Endpoint URL
     */
    update: (memoryId) => `${BASE_MEMORY_PATH}/${memoryId}`,

    /**
     * Delete endpoint for a memory fact by memoryId
     * @param {string} memoryId - Memory ID
     * @returns {string} Endpoint URL
     */
    delete: (memoryId) => `${BASE_MEMORY_PATH}/${memoryId}`,
  },
};
