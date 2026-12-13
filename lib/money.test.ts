import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatEuro, hasAtMostTwoDecimals, roundEuro } from "./money";

describe("money", () => {
  it("formats euro amounts for Austria", () => {
    const formatted = formatEuro(25);
    assert.match(formatted, /25/);
    assert.match(formatted, /€/);
  });

  it("rounds to cents", () => {
    assert.equal(roundEuro(10.126), 10.13);
  });

  it("detects extra decimal places", () => {
    assert.equal(hasAtMostTwoDecimals(10.12), true);
    assert.equal(hasAtMostTwoDecimals(10.123), false);
  });
});
