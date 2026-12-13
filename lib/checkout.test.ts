import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseCheckoutInput, publicDonorLabel } from "./checkout";
import { progressPercent } from "./stats";

describe("parseCheckoutInput", () => {
  it("accepts a valid anonymous donation", () => {
    const result = parseCheckoutInput({
      amount: 25,
      visibility: "anonymous",
    });

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.deepEqual(result.value, {
        amount: 25,
        visibility: "anonymous",
        displayName: "",
      });
    }
  });

  it("requires a name for named donations", () => {
    const result = parseCheckoutInput({
      amount: 50,
      visibility: "named",
      displayName: "   ",
    });

    assert.equal(result.ok, false);
  });

  it("keeps a trimmed public name", () => {
    const result = parseCheckoutInput({
      amount: "100.5",
      visibility: "named",
      displayName: "  HDCT Wien  ",
    });

    assert.equal(result.ok, true);
    if (result.ok) {
      assert.equal(result.value.amount, 100.5);
      assert.equal(result.value.displayName, "HDCT Wien");
      assert.equal(publicDonorLabel(result.value), "HDCT Wien");
    }
  });

  it("rejects amounts outside the allowed range", () => {
    assert.equal(parseCheckoutInput({ amount: 0.5, visibility: "anonymous" }).ok, false);
    assert.equal(
      parseCheckoutInput({ amount: 100_001, visibility: "anonymous" }).ok,
      false,
    );
  });

  it("rejects more than two decimal places", () => {
    const result = parseCheckoutInput({
      amount: 10.123,
      visibility: "anonymous",
    });

    assert.equal(result.ok, false);
  });
});

describe("progressPercent", () => {
  it("caps progress at 100 percent", () => {
    assert.equal(progressPercent(0, 500_000), 0);
    assert.equal(progressPercent(250_000, 500_000), 50);
    assert.equal(progressPercent(600_000, 500_000), 100);
  });
});
