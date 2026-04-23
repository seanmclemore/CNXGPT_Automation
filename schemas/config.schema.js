/**
 * Schema for the /api/config response — used by IXHS-9023.
 *
 * The endpoint returns the full startup config (many optional fields). This schema only
 * asserts the build-metadata fields wired up in IXHS-9021:
 *   - gitSha:    40-char commit SHA from `docker build --build-arg GIT_SHA=...` (empty string when unset)
 *   - buildDate: ISO 8601 UTC timestamp from `docker build --build-arg BUILD_DATE=...` (empty string when unset)
 *
 * Note: the app version rendered in the Help modal comes from Vite's `__APP_VERSION__`
 * (compiled in at bundle time from package.json), NOT from /api/config — so there is
 * no `version` key on this response. The Xray test case IXHS-9023 references a
 * "/api/version" endpoint; the actual endpoint is /api/config, and the version field
 * is not part of it.
 *
 * `additionalProperties: true` so unrelated config keys don't fail validation.
 */
export const ConfigSchema = {
  type: "object",
  required: ["gitSha", "buildDate"],
  properties: {
    gitSha: { type: "string" },
    buildDate: { type: "string" },
  },
  additionalProperties: true,
};
