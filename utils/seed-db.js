import { readFileSync } from "fs";
import { resolve } from "path";
import { MongoClient, ObjectId } from "mongodb";

const SEED_DATA_PATH = resolve(__dirname, "../test-data/seed/seed-data.json");
const OID_FIELDS = new Set(["_id", "user", "team", "teamId", "reviewer", "approver", "UserObjectId", "TeamObjectId"]);

/**
 * Seeds a MongoDB instance with test data using the native Node.js driver.
 * Caller is responsible for checking MONGO_URI is set before invoking.
 *
 * Connects directly to the URI — works identically for Docker (localhost),
 * remote, or cloud-hosted MongoDB instances.
 *
 * Each document is inserted individually; duplicate-key errors are silently ignored.
 */
export async function seedDb() {
  const mongoUri = process.env.MONGO_URI;
  console.log(`[seed-db] Connecting to ${mongoUri}...`);

  let seedData;
  try {
    seedData = JSON.parse(readFileSync(SEED_DATA_PATH, "utf-8"));
  } catch (err) {
    console.warn(`[seed-db] Could not read seed data: ${err.message}`);
    return;
  }

  const client = new MongoClient(mongoUri);

  try {
    await client.connect();
    const dbName = new URL(mongoUri).pathname.replace("/", "");
    if (!dbName) {
      console.warn("[seed-db] MONGO_URI must include a database name (e.g. mongodb://host:27017/mydb)");
      return;
    }
    const db = client.db(dbName);

    let inserted = 0;
    let skipped = 0;

    for (const [collection, documents] of Object.entries(seedData)) {
      if (!Array.isArray(documents) || documents.length === 0) {
        continue;
      }

      const col = db.collection(collection);
      for (const doc of documents) {
        try {
          await col.insertOne(toDriverDoc(doc));
          inserted++;
        } catch (err) {
          if (err.code === 11000) {
            skipped++;
          } else {
            console.warn(`[seed-db] Warning on ${collection}: ${err.message}`);
          }
        }
      }
    }

    console.log(`[seed-db] Seed complete. Inserted: ${inserted}, Skipped (dupes): ${skipped}`);
  } catch (err) {
    console.warn(`[seed-db] Seeding encountered an error: ${err.message}`);
  } finally {
    await client.close();
  }
}

/**
 * Resolves date placeholders like $TODAY, $YESTERDAY, $LAST_MONTH to ISO strings.
 */
function resolveDatePlaceholder(value) {
  const now = new Date();
  switch (value) {
    case "$TODAY":
      return new Date(now.setHours(now.getHours() - 1)).toISOString();
    case "$YESTERDAY": {
      const d = new Date();
      d.setDate(d.getDate() - 1);
      return d.toISOString();
    }
    case "$LAST_MONTH": {
      const d = new Date();
      d.setMonth(d.getMonth() - 1);
      return d.toISOString();
    }
    default:
      return null;
  }
}

/**
 * Converts a plain JSON document to a MongoDB driver-compatible document,
 * wrapping 24-char hex strings in known ID fields with ObjectId.
 * Also resolves date placeholders ($TODAY, $YESTERDAY, $LAST_MONTH).
 */
function toDriverDoc(doc) {
  return JSON.parse(JSON.stringify(doc), (key, value) => {
    if (typeof value === "string" && /^[a-f0-9]{24}$/.test(value) && OID_FIELDS.has(key)) {
      return new ObjectId(value);
    }
    if (key === "owners" && Array.isArray(value)) {
      return value.map((v) => (typeof v === "string" && /^[a-f0-9]{24}$/.test(v) ? new ObjectId(v) : v));
    }
    if (typeof value === "string" && value.startsWith("$")) {
      const resolved = resolveDatePlaceholder(value);
      if (resolved) {
        return new Date(resolved);
      }
    }
    return value;
  });
}
