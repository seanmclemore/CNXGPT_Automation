const sql = require("mssql");
const { DefaultAzureCredential } = require("@azure/identity");

/**
 * Establishes a secure connection to the Azure SQL database using AAD authentication.
 *
 * @async
 * @function getConnection
 * @returns {Promise<sql.ConnectionPool>} A promise resolving to an active SQL connection pool.
 * @throws {Error} If authentication or database connection fails.
 *
 * @example
 * const { getConnection } = require("./connectionString");
 * const pool = await getConnection();
 * const result = await pool.request().query("SELECT TOP 1 * FROM SomeTable");
 * console.log(result.recordset);
 * @author Sean Mclemore
 */
async function getConnection() {
  const credential = new DefaultAzureCredential();
  const tokenResponse = await credential.getToken("https://database.windows.net/.default");
  console.log("SQL_SERVER env variable:", process.env.SQL_SERVER);

  return await sql.connect({
    server: process.env.SQL_SERVER,
    database: "data-analytics",
    options: { encrypt: true },
    authentication: {
      type: "azure-active-directory-access-token",
      options: { token: tokenResponse.token },
    },
  });
}

module.exports = { getConnection, sql };
