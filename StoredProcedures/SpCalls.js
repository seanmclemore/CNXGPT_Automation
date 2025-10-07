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

module.exports = { callSPGetAssistantRoster, callSPGetTeamOwnerCounts };
