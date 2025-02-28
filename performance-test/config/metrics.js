// metrics.js
// eslint-disable-next-line import/no-unresolved
import { Trend, Counter } from "k6/metrics";

export const metrics = {
  responseTime: new Trend("response_time"),
  responseSize: new Trend("response_size"),
  successCount: new Counter("success_count"),
  timeoutErrors: new Counter("timeout_errors"),
  serverErrors: new Counter("server_errors"),
  otherErrors: new Counter("other_errors"),
  status200: new Counter("status_200"),
  status400: new Counter("status_400"),
  status401: new Counter("status_401"),
  status403: new Counter("status_403"),
  status404: new Counter("status_404"),
};
