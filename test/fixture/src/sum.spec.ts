import { beforeEach, describe, expect, it } from "vitest";

let total = 0;

describe("sum", () => {
  beforeEach(() => {
    total = 0;
  });

  it("adds", () => {
    total += 2;
    expect(total).toBe(2);
  });
});
