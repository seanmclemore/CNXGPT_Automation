const vus = parseInt(__ENV.vus || "1");
const iterations = parseInt(__ENV.iterations || "1");
export const defaultBrowserOptions = {
  scenarios: {
    browser: {
      executor: "per-vu-iterations",
      vus: vus,
      iterations: iterations,
      options: {
        browser: {
          type: "chromium", // or "firefox", "webkit"
        },
      },
    },
  },
};
