import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getGooglePayConfig, isCheckoutId } from "./sumup";

describe("isCheckoutId", () => {
  it("accepts a SumUp checkout UUID", () => {
    assert.equal(isCheckoutId("2ceffb63-cbbe-4227-87cf-0409dd191a98"), true);
  });

  it("rejects open URLs and junk", () => {
    assert.equal(isCheckoutId("https://api.sumup.com/v0.1/checkouts/abc"), false);
    assert.equal(isCheckoutId("../etc/passwd"), false);
    assert.equal(isCheckoutId(""), false);
  });
});

describe("getGooglePayConfig", () => {
  it("is off without a Google merchant ID", () => {
    const previous = process.env.GOOGLE_PAY_MERCHANT_ID;
    delete process.env.GOOGLE_PAY_MERCHANT_ID;

    assert.equal(getGooglePayConfig(), null);

    if (previous === undefined) {
      delete process.env.GOOGLE_PAY_MERCHANT_ID;
    } else {
      process.env.GOOGLE_PAY_MERCHANT_ID = previous;
    }
  });
});
