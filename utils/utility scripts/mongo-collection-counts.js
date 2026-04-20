/**
 * MongoDB Collection Count Utility — Prod01
 *
 * Counts documents in all key collections across the cnxgpt database.
 * Connection: ixhe-prod-01-wus2
 *
 * Usage: node "utils/utility scripts/mongo-collection-counts.js"
 */

import { MongoClient } from "mongodb";
import * as dotenv from "dotenv";
dotenv.config();

// To run this script, add the following variable to your .env file:
// MONGO_PROD01_URI=mongodb+srv://<user>:<password>@<host>/?appName=<appName>
const CONNECTION_STRING = process.env.MONGO_PROD01_URI;
if (!CONNECTION_STRING) {
  console.error("Error: MONGO_PROD01_URI is not set in .env");
  process.exit(1);
}

const DB_NAME = "cnxgpt";

const COLLECTIONS = [
  "assistants",
  "assistantmanagements",
  "balances",
  "conversations",
  "files",
  "messages",
  "organizations",
  "presets",
  "sharedlinks",
  "systemprompts",
  "teams",
  "tokens",
  "userotps",
  "userteams",
  "users",
  "AdminUi_Audit",
  "AdminUi_Roles",
  "AdminUi_TeamConfigurations",
  "AdminUi_Users",
];

async function run() {
  const client = new MongoClient(CONNECTION_STRING);

  try {
    await client.connect();
    const db = client.db(DB_NAME);

    console.log(`\nProd-cnx — ${DB_NAME} — Collection Counts`);
    console.log("=".repeat(50));

    const results = await Promise.all(
      COLLECTIONS.map(async (name) => {
        try {
          const count = await db.collection(name).countDocuments();
          return { name, count, error: null };
        } catch (err) {
          return { name, count: null, error: err.message };
        }
      })
    );

    for (const { name, count, error } of results) {
      if (error) {
        console.log(`  ${name.padEnd(30)} ERROR: ${error}`);
      } else {
        console.log(`  ${name.padEnd(30)} ${count.toLocaleString()}`);
      }
    }

    console.log("=".repeat(50));
    const total = results.reduce((sum, r) => sum + (r.count ?? 0), 0);
    console.log(`  ${"TOTAL".padEnd(30)} ${total.toLocaleString()}\n`);
  } finally {
    await client.close();
  }
}

run().catch((err) => {
  console.error("Connection failed:", err.message);
  process.exit(1);
});
