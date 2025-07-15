/**
 * API endpoint configurations for different services
 */
const BASE_ASSISTANTS_PATH = "/api/assistants/v2";
const BASE_CONVERSATIONS_PATH = "/api/convos";
const BASE_ENDPOINTS_PATH = "/api/endpoints";
const BASE_ACCESSLEVEL_PATH = "/api/accesslevel";
const BASE_FILES_PATH = "/api/files";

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
  },
  conversations: {
    //Base endpoint for listing all conversations
    list: BASE_CONVERSATIONS_PATH,
    getById: (id) => `${BASE_CONVERSATIONS_PATH}/${id}`,
    genTitle: `${BASE_CONVERSATIONS_PATH}/gen_title`,
    delete: `${BASE_CONVERSATIONS_PATH}/clear`,
  },

  endpoints: {
    list: BASE_ENDPOINTS_PATH,
  },

  useraccess: {
    list: BASE_ACCESSLEVEL_PATH,
    getById: () => `${BASE_ACCESSLEVEL_PATH}`,
  },
  files: {
    /**
     * Upload files endpoint
     */
    upload: BASE_FILES_PATH,
    list: `${BASE_FILES_PATH}`,
    delete: BASE_FILES_PATH,
  },
};
