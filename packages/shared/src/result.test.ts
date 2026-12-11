import { describe, expect, it } from "vitest";

import { err, ok, type Result } from "./result.js";

function divide(a: number, b: number): Result<number, "division-by-zero"> {
  if (b === 0) {
    return err("division-by-zero");
  }
  return ok(a / b);
}

describe("ok/err", () => {
  it("builds an ok result", () => {
    expect(divide(10, 2)).toEqual({ ok: true, value: 5 });
  });

  it("builds an err result", () => {
    expect(divide(10, 0)).toEqual({ ok: false, error: "division-by-zero" });
  });

  it("narrows with the ok discriminator", () => {
    const result = divide(10, 2);
    if (result.ok) {
      expect(result.value).toBe(5);
    } else {
      expect.unreachable("expected an ok result");
    }
  });
});
