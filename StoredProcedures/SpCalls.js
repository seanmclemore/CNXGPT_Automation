const { getConnection, sql } = require("./connectionString");

/**
 * Executes the stored procedure `spGetAssistantRoster`.
 *
 * @async
 * @function callSPGetAssistantRoster
 * @author Sean Mclemore
 * @param {string} orgId - The organization ID (UUID) to filter results.
 * @param {string} [interval="7"] - The time interval (e.g., "7", "1M").
 * @param {number} [byTeam=1] - Flag indicating whether to group results by team (1 = true, 0 = false).
 * @returns {Promise<Array<Object>>} Resolves with an array of assistant roster records.
 * @throws {Error} If the database call fails.
 *
 * @example
 * const rows = await callSPGetAssistantRoster("095cf8eb-b79d-4542-9ae1-dbd9cce8ed28");
 * console.log(rows);
 */
async function callSPGetAssistantRoster(orgId, interval = "7", byTeam = 1) {
  try {
    const pool = await getConnection(); // no need to pass server/db, it's inside getConnection

    const result = await pool
      .request()
      .input("orgId", sql.UniqueIdentifier, orgId)
      .input("interval", sql.NVarChar, interval)
      .input("byTeam", sql.Int, byTeam)
      .execute("spGetAssistantRoster");

    return result.recordset;
  } catch (err) {
    console.error("DB Error in callSPGetAssistantRoster:", err);
    throw err;
  }
}

/**
 * Executes the stored procedure `spGetTeamOwnerCounts`.
 *
 * @async
 * @function callSPGetTeamOwnerCounts
 * @author Sean Mclemore
 * @param {string} orgId - The organization ID (UUID). **Required**.
 * @param {string} [interval="0"] - The time interval (e.g., "0", "1M").
 * @param {string|null} [team=null] - Optional team filter.
 * @param {string|null} [searchValue=null] - Optional search filter.
 * @returns {Promise<Array<Object>>} Resolves with an array of team owner count records.
 * @throws {Error} If `orgId` is missing or the database call fails.
 *
 * @example
 * const rows = await callSPGetTeamOwnerCounts("095cf8eb-b79d-4542-9ae1-dbd9cce8ed28", "1M", "CNX2");
 * console.log(rows);
 */
async function callSPGetTeamOwnerCounts(orgId, interval = "0", team = null, searchValue = null) {
  if (!orgId) {
    throw new Error("orgId is required");
  }

  const pool = await getConnection();

  const request = pool.request().input("orgId", sql.UniqueIdentifier, orgId).input("interval", sql.NVarChar, interval);

  if (team !== null) {
    request.input("Team", sql.NVarChar, team);
  }
  if (searchValue !== null) {
    request.input("searchValue", sql.NVarChar, searchValue);
  }

  const result = await request.execute("spGetTeamOwnerCounts");
  return result.recordset;
}

/**
 * Call spGetSuperAdminCounts
 * @param {string} orgId - Organization identifier (required).
 * @param {string} [interval="0"] - Interval code (e.g. '0', '7', '30', '1M', '3M').
 * @returns {Promise<Object[]>} - Super admin totals recordset.
 * @throws {Error} If DB call fails or orgId is missing.
 */
async function callSPGetSuperAdminCounts(orgId, interval = "0") {
  if (!orgId) {
    throw new Error("orgId is required");
  }

  try {
    const pool = await getConnection();
    const result = await pool
      .request()
      .input("orgId", sql.UniqueIdentifier, orgId)
      .input("interval", sql.NVarChar, interval)
      .execute("spGetSuperAdminCounts");

    return result.recordset;
  } catch (err) {
    console.error("DB Error in callSPGetSuperAdminCounts:", err);
    throw err;
  }
}

/**
 * Executes the stored procedure `spGetUserRoster`.
 *
 * @async
 * @function callSPGetUserRoster
 * @param {string} orgId - Organization identifier (required, UUID).
 * @param {string} [interval="0"] - Interval code (e.g., '0', '7', '30', '1M', '3M').
 * @param {number} [byTeam=0] - Optional flag to filter results by team.
 * @param {string|null} [searchValue=null] - Optional search string to filter user roster.
 * @returns {Promise<Array<Object>>} Resolves with an array of user roster records.
 * @throws {Error} If the database call fails or orgId is missing.
 *
 * @example
 * const rows = await callSPGetUserRoster("095cf8eb-b79d-4542-9ae1-dbd9cce8ed28", "7", 1);
 * console.log(rows);
 */
async function callSPGetUserRoster(orgId, interval = "0", userlist = 0, searchValue = "") {
  if (!orgId) {
    throw new Error("orgId is required");
  }

  try {
    const pool = await getConnection();
    const request = pool
      .request()
      .input("orgId", sql.NVarChar, orgId)
      .input("interval", sql.NVarChar, interval)
      .input("userlist", sql.Int, userlist)
      .input("searchValue", sql.NVarChar, searchValue);

    const result = await request.execute("spGetUserRoster");
    return result.recordset;
  } catch (err) {
    console.error("DB Error in callSPGetUserRoster:", err);
    throw err;
  }
}
/**
 * Executes the stored procedure `spGetUserAssistantMetricsCounts`. Assistant's page top and bottom grid.
 *
 * @async
 * @function callSPGetUserAssistantMetricsCounts
 * @param {string} orgId - Organization identifier (UUID).
 * @param {string} [interval="0"] - Interval code ('0','7','30','1M','3M').
 * @param {string} [assistantId=""] - Assistant OID.
 * @param {number} [usersByAssistant=0] - Flag to retrieve users by assistant.
 * @returns {Promise<Array<Object>>}
 */
async function callSPGetUserAssistantMetricsCounts(orgId, interval = "0", assistantId = "", usersByAssistant = 0) {
  if (!orgId) {
    throw new Error("orgId is required");
  }

  const pool = await getConnection();
  const result = await pool
    .request()
    .input("orgId", sql.UniqueIdentifier, orgId)
    .input("interval", sql.NVarChar, interval)
    .input("assistant_id", sql.NVarChar, assistantId)
    .input("usersbyassistant", sql.Int, usersByAssistant)
    .execute("spGetUserAssistantMetricsCounts");

  return result.recordset;
}

async function callSPGetUserUsageSummaryMetricsCounts(orgId, interval = "0", user = "") {
  const pool = await getConnection();
  const result = await pool
    .request()
    .input("orgId", sql.NVarChar, orgId)
    .input("interval", sql.NVarChar, interval)
    .input("user", sql.NVarChar, user)
    .execute("spGetUserUsageSummaryMetricsCounts");
  return result.recordset;
}
async function callSPGetUserUsageMetricsCounts(orgId, interval = "0", user = "") {
  if (!orgId) {
    throw new Error("orgId is required");
  }

  const pool = await getConnection();
  const result = await pool
    .request()
    .input("orgId", sql.UniqueIdentifier, orgId)
    .input("interval", sql.NVarChar, interval)
    .input("user", sql.NVarChar, user)
    .execute("spGetUserUsageMetricsCounts");

  return result.recordset;
}
module.exports = {
  callSPGetAssistantRoster,
  callSPGetTeamOwnerCounts,
  callSPGetSuperAdminCounts,
  callSPGetUserRoster,
  callSPGetUserAssistantMetricsCounts,
  callSPGetUserUsageSummaryMetricsCounts,
  callSPGetUserUsageMetricsCounts,
};
