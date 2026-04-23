import { test as base, expect } from "@playwright/test";
import { loginWithout2fa } from "../../../utils/login-b2c-helper.js";
import { getEnvProfile } from "../../../utils/env-helper.js";
import { BaseApiClient } from "../../../api-clients/base.client.js";
import { AssistantsClient } from "../../../api-clients/cnxgpt/assistant.client.js";
import fs from "fs";
import path from "path";

/**
 * API Seed Data Utility — Signs in with each user from the config,
 * creates assistants and conversations.
 *
 * Each user authenticates with their own email/password from seed-config.json.
 * No dependency on api.fixture or .env credentials.
 *
 * Config file (utils/seed-config.json):
 * {
 *   "baseURL": "https://business.stg.ixhello.com",
 *   "users": [
 *     { "email": "user1@example.com", "password": "Pass123!" },
 *     { "email": "user2@example.com", "password": "Pass456!" }
 *   ],
 *   "assistantsPerUser": 3000,
 *   "conversationsPerAssistant": 2,
 *   "assistantsWithConversations": 10
 * }
 *
 * Run:
 *   npm run seed
 *
 * @author Sean McLemore
 */

// ─── Load Config ─────────────────────────────────────────────────────────────
const CONFIG_PATH = path.resolve(__dirname, "../../../utils/seed-config.json");
if (!fs.existsSync(CONFIG_PATH)) {
  throw new Error(
    `seed-config.json not found at ${CONFIG_PATH}. Copy utils/seed-config.example.json to utils/seed-config.json and fill in real credentials.`
  );
}
const config = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf-8"));

const USERS = config.users || [];
const BASE_URL = config.baseURL || process.env.CNXCHAT_URL || "https://qa-01-employee.ixplatform.ai";
const ASSISTANTS_PER_USER = config.assistantsPerUser || 5;
const CONVERSATIONS_PER_ASSISTANT = config.conversationsPerAssistant || 2;
const ASSISTANTS_WITH_CONVOS = config.assistantsWithConversations || ASSISTANTS_PER_USER;
const MODEL = config.model || "gpt-5.4";
const CATEGORIES = config.categories || ["CX", "Sales", "HR", "IT", "Finance"];
const BATCH_SIZE = config.batchSize || 50;

const ASSISTANT_TOPICS = [
  "Customer Support",
  "Code Review",
  "Data Analysis",
  "Project Planning",
  "Sales Enablement",
  "Onboarding Guide",
  "Knowledge Base",
  "Quality Assurance",
  "Security Advisor",
  "Technical Writer",
  "Budget Forecasting",
  "Meeting Summarizer",
  "Research Assistant",
  "Training Coach",
  "Compliance Checker",
  "Marketing Strategy",
  "Product Roadmap",
  "Incident Response",
  "API Documentation",
  "Performance Tuning",
];

const CONVERSATION_MESSAGES = config.messages || [
  "Hello, what can you help me with?",
  "Can you explain that in more detail?",
  "Give me a practical example",
  "How would this apply to a real-world scenario?",
  "Summarize everything we discussed",
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

/**
 * Sends a chat message, retrying with exponential backoff on 429 rate-limit responses.
 */
async function chatWithBackoff(assistantClient, payload, maxRetries = 4) {
  let delay = 2000;
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    const response = await assistantClient.chatWithAssistant(payload);
    if (response.status !== 429) {
      return response;
    }
    if (attempt < maxRetries) {
      console.log(`    ⏳ Rate limited (429) — retrying in ${delay / 1000}s (attempt ${attempt}/${maxRetries})`);
      await new Promise((r) => setTimeout(r, delay));
      delay *= 2;
    }
  }
  return await assistantClient.chatWithAssistant(payload);
}

function generateAssistantName(index) {
  const uid = Date.now().toString(36).slice(-4) + Math.random().toString(36).slice(2, 5);
  return `API dummy assistant ${index + 1} [${uid}]`;
}

function generateInstructions(topic) {
  const prefixes = ["You are an expert", "You specialize in", "You are a professional", "You are an experienced"];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  return `${prefix} ${topic.toLowerCase()} assistant. Help users with ${topic.toLowerCase()}-related tasks.`;
}

/**
 * Signs in a user via headless browser and returns an authenticated AssistantsClient.
 * Returns the browser context so it stays open (keeps the session alive).
 */
async function loginAndGetClient(browser, email, password) {
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log(`  🔑 Signing in as ${email}...`);
  await page.goto(BASE_URL);

  const profile = getEnvProfile(BASE_URL);
  if (profile && profile.hasSignInButton) {
    await page.getByTestId("openid").click();
    await loginWithout2fa(page, email, password);
  }

  await page.waitForLoadState("networkidle");
  await Promise.any([
    page.getByTestId("new-conversation-button").waitFor({ state: "visible", timeout: 30000 }),
    page.getByTestId("presets-button").waitFor({ state: "visible", timeout: 30000 }),
    page.getByTestId("home-button").waitFor({ state: "visible", timeout: 30000 }),
  ]);

  const storageState = await context.storageState();
  console.log(`  ✅ Signed in as ${email} — session kept open`);

  const baseClient = new BaseApiClient();
  baseClient.baseURL = BASE_URL;
  const apiContext = await baseClient.createContext(storageState);

  return { client: new AssistantsClient(apiContext), apiContext, browserContext: context };
}

// ─── Tests ───────────────────────────────────────────────────────────────────

const test = base.extend({});

for (const user of USERS) {
  const userLabel = user.email;

  test.describe(`Seed data for ${userLabel}`, { tag: ["@seed-data"] }, () => {
    test.describe.configure({ mode: "serial" });

    const assistantTimeMs = ASSISTANTS_PER_USER * 1500;
    const convoTimeMs = ASSISTANTS_WITH_CONVOS * CONVERSATIONS_PER_ASSISTANT * 15000;
    test.setTimeout(Math.max(assistantTimeMs + convoTimeMs, 300_000));

    let assistantClient;
    let apiContext;
    let browserContext;
    const createdAssistants = [];

    test.beforeAll(async ({ browser }) => {
      const result = await loginAndGetClient(browser, user.email, user.password);
      assistantClient = result.client;
      apiContext = result.apiContext;
      browserContext = result.browserContext;
    });

    test.afterAll(async () => {
      if (apiContext) {
        await apiContext.dispose();
      }
      if (browserContext) {
        await browserContext.close();
      }
    });

    test(`Create ${ASSISTANTS_PER_USER} assistants for ${userLabel}`, async () => {
      const startTime = Date.now();
      let failed = 0;
      let skipped = 0;

      // Fetch existing assistant names to avoid duplicates
      const existingNames = new Set();
      try {
        const listResponse = await assistantClient.listAssistants({ order: "desc", limit: 100 });
        const existing = listResponse.data?.data || listResponse.data || [];
        for (const a of existing) {
          if (a.name) {
            existingNames.add(a.name);
          }
        }
        console.log(`  ℹ️  Found ${existingNames.size} existing assistants`);
      } catch {
        console.log("  ℹ️  Could not fetch existing assistants");
      }

      for (let i = 0; i < ASSISTANTS_PER_USER; i++) {
        const name = generateAssistantName(i);

        if (existingNames.has(name)) {
          skipped++;
          continue;
        }

        const topic = ASSISTANT_TOPICS[i % ASSISTANT_TOPICS.length];
        const category = CATEGORIES[i % CATEGORIES.length];

        try {
          const response = await assistantClient.createAssistant({
            name,
            description: `Auto-generated ${topic.toLowerCase()} assistant for testing`,
            instructions: generateInstructions(topic),
            model: MODEL,
            tools: ["searchonline", { type: "code_interpreter" }, { type: "file_search" }],
            metadata: {
              category,
              management: { sharedWith: "Private", owners: [], teams: [] },
            },
          });

          if (response.status === 201) {
            createdAssistants.push({ id: response.data.id, name, model: MODEL });
          } else {
            console.error(`  ❌ [${i + 1}] "${name}": HTTP ${response.status}`);
            failed++;
          }
        } catch (error) {
          console.error(`  ❌ [${i + 1}] "${name}": ${error.message}`);
          failed++;
        }

        if ((i + 1) % BATCH_SIZE === 0 || i === ASSISTANTS_PER_USER - 1) {
          const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
          const rate = ((i + 1) / ((Date.now() - startTime) / 1000)).toFixed(1);
          console.log(
            `  📦 Progress: ${i + 1}/${ASSISTANTS_PER_USER} — ${createdAssistants.length} created, ${skipped} skipped, ${failed} failed — ${elapsed}s — ${rate}/s`
          );
        }
      }

      const duration = ((Date.now() - startTime) / 1000).toFixed(1);
      console.log(
        `\n📊 Total: ${createdAssistants.length} created, ${skipped} skipped, ${failed} failed — ${duration}s`
      );
      expect(createdAssistants.length).toBeGreaterThan(0);
    });

    test(`Create conversations for ${userLabel}'s assistants`, async () => {
      test.skip(createdAssistants.length === 0, "No assistants created — skipping");

      const subset = createdAssistants.slice(0, ASSISTANTS_WITH_CONVOS);
      console.log(`\n💬 Adding conversations to ${subset.length} of ${createdAssistants.length} assistants`);

      let totalMessages = 0;

      for (let ai = 0; ai < subset.length; ai++) {
        const assistant = subset[ai];
        console.log(`\n🤖 [${ai + 1}/${subset.length}] "${assistant.name}"`);

        for (let ci = 0; ci < CONVERSATIONS_PER_ASSISTANT; ci++) {
          const msgCount = Math.min(2 + Math.floor(Math.random() * 3), CONVERSATION_MESSAGES.length);
          const messages = CONVERSATION_MESSAGES.slice(0, msgCount);

          console.log(`  💬 Conversation ${ci + 1}/${CONVERSATIONS_PER_ASSISTANT} (${messages.length} msgs)`);

          for (let mi = 0; mi < messages.length; mi++) {
            const text = messages[mi];
            const preview = text.length > 50 ? text.slice(0, 50) + "..." : text;

            try {
              const response = await chatWithBackoff(assistantClient, {
                text,
                model: assistant.model,
                assistant_id: assistant.id,
              });

              if (response.status === 200) {
                console.log(`    ✅ [${mi + 1}] "${preview}"`);
                totalMessages++;
              } else {
                console.error(`    ❌ [${mi + 1}] HTTP ${response.status}`);
              }
            } catch (error) {
              console.error(`    ❌ [${mi + 1}] ${error.message}`);
            }
          }
        }
      }

      console.log(`\n📊 Total messages sent: ${totalMessages}`);
      expect(totalMessages).toBeGreaterThan(0);
    });
  });
}
