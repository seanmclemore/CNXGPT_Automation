const sql = require("mssql");
const { DefaultAzureCredential } = require("@azure/identity");

let poolPromise = null;

/**
 * Establishes a secure connection to the Azure SQL database using AAD authentication.
 * Uses an explicit ConnectionPool instance (not the global singleton) so multiple
 * concurrent requests can be served in parallel without contention.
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
  if (poolPromise) {
    const pool = await poolPromise;
    if (pool.connected) {
      return pool;
    }
    poolPromise = null;
  }

  poolPromise = (async () => {
    const credential = new DefaultAzureCredential();
    const tokenResponse = await credential.getToken("https://database.windows.net/.default");
    console.log("SQL_SERVER env variable:", process.env.SQL_SERVER);

    const pool = new sql.ConnectionPool({
      server: process.env.SQL_SERVER,
      database: "data-analytics",
      pool: { max: 10, min: 2, idleTimeoutMillis: 30000 },
      requestTimeout: 120000,
      options: { encrypt: true },
      authentication: {
        type: "azure-active-directory-access-token",
        options: { token: tokenResponse.token },
      },
    });

    await pool.connect();
    return pool;
  })();

  return poolPromise;
}

module.exports = { getConnection, sql };
