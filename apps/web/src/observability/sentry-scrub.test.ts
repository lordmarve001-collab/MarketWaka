import { describe, expect, it } from "vitest";

import { scrubSentryEvent } from "./sentry-scrub";

describe("scrubSentryEvent", () => {
  it("redacts sensitive fields in body, headers, extras and user", () => {
    const scrubbed = scrubSentryEvent({
      request: {
        data: {
          phoneNumber: "+2348012345678",
          amount: 12500,
          nested: { apiToken: "secret-token", note: "keep me" },
        },
        headers: {
          authorization: "Bearer secret",
          cookie: "session=secret",
          "x-custom": "keep",
        },
      },
      extra: { password: "hunter2", label: "keep" },
      user: { email: "person@example.com", id: "7" },
    });

    expect(scrubbed.request?.data).toEqual({
      phoneNumber: "[Redacted]",
      amount: 12500,
      nested: { apiToken: "[Redacted]", note: "keep me" },
    });
    expect(scrubbed.request?.headers).toEqual({
      authorization: "[Redacted]",
      cookie: "[Redacted]",
      "x-custom": "keep",
    });
    expect(scrubbed.extra).toEqual({ password: "[Redacted]", label: "keep" });
    expect(scrubbed.user).toEqual({ email: "[Redacted]", id: "7" });
    expect(JSON.stringify(scrubbed)).not.toContain("secret-token");
    expect(JSON.stringify(scrubbed)).not.toContain("+2348012345678");
  });

  it("scrubs JSON-string request bodies", () => {
    const scrubbed = scrubSentryEvent({
      request: {
        data: JSON.stringify({ token: "abc", amount: 5 }),
      },
    });

    expect(scrubbed.request?.data).toBe(JSON.stringify({ token: "[Redacted]", amount: 5 }));
  });
});
