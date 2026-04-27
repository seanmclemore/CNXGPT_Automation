import { MongoClient, ObjectId } from "mongodb";

async function withMongo(mongoUri, fn) {
  const dbName = new URL(mongoUri).pathname.replace("/", "");
  if (!dbName) {
    throw new Error("MONGO_URI must include a database name in the path");
  }
  const client = new MongoClient(mongoUri);
  try {
    await client.connect();
    return await fn(client.db(dbName));
  } finally {
    await client.close();
  }
}

/**
 * Returns the current tokenCredits for a user, or null if no Balance document exists.
 * @param {string} mongoUri
 * @param {string} userId - 24-char hex MongoDB ObjectId string
 * @param {string} orgId
 * @returns {Promise<number|null>}
 */
export async function getTokenCredits(mongoUri, userId, orgId) {
  return withMongo(mongoUri, (db) =>
    db
      .collection("balances")
      .findOne({ user: new ObjectId(userId), orgId })
      .then((doc) => doc?.tokenCredits ?? null)
  );
}

/**
 * Sets tokenCredits for a user. No-ops if no Balance document exists.
 * @param {string} mongoUri
 * @param {string} userId - 24-char hex MongoDB ObjectId string
 * @param {string} orgId
 * @param {number} tokenCredits
 */
export async function setTokenCredits(mongoUri, userId, orgId, tokenCredits) {
  return withMongo(mongoUri, (db) =>
    db.collection("balances").updateOne({ user: new ObjectId(userId), orgId }, { $set: { tokenCredits } })
  );
}
