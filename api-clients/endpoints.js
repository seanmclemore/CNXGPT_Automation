/**
 * API endpoint configurations for different services
 */
const BASE_ASSISTANTS_PATH = "/api/assistants/v2";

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
  },
};
