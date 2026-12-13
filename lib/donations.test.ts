import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  donationBadges,
  donorInitial,
  formatDonationWhen,
  publicNameFromDescription,
  sortDonations,
  summarizeDonations,
  visibleDonations,
  type PublicDonation,
} from "./donations";

function donation(
  checkoutId: string,
  amountEur: number,
  displayName: string,
  createdAt: string,
): PublicDonation {
  return { checkoutId, amountEur, displayName, createdAt };
}

describe("publicNameFromDescription", () => {
  it("reads the public name from the SumUp description", () => {
    assert.equal(publicNameFromDescription("HDCT Spende 2027 · Vera Mund"), "Vera Mund");
    assert.equal(publicNameFromDescription("HDCT Spende 2027 · Anonym"), "Anonym");
    assert.equal(publicNameFromDescription(""), "Anonym");
  });
});

describe("visibleDonations", () => {
  it("hides entries older than 365 days", () => {
    const now = Date.parse("2026-11-07T12:00:00.000Z");
    const kept = donation("a", 10, "A", "2026-10-01T00:00:00.000Z");
    const gone = donation("b", 20, "B", "2025-10-01T00:00:00.000Z");

    assert.deepEqual(
      visibleDonations([kept, gone], now).map((entry) => entry.checkoutId),
      ["a"],
    );
  });
});

describe("sortDonations", () => {
  it("sorts by amount then recency", () => {
    const items = [
      donation("small", 10, "A", "2026-11-07T10:00:00.000Z"),
      donation("big-old", 200, "B", "2026-11-06T10:00:00.000Z"),
      donation("big-new", 200, "C", "2026-11-07T11:00:00.000Z"),
    ];

    assert.deepEqual(
      sortDonations(items, "amount").map((entry) => entry.checkoutId),
      ["big-new", "big-old", "small"],
    );
  });
});

describe("summarizeDonations", () => {
  it("sums visible gifts", () => {
    const summary = summarizeDonations([
      donation("a", 25, "A", new Date().toISOString()),
      donation("b", 75.5, "B", new Date().toISOString()),
    ]);

    assert.equal(summary.totalEur, 100.5);
    assert.equal(summary.donationCount, 2);
    assert.equal(summary.goalEur, 500_000);
  });
});

describe("donationBadges", () => {
  it("marks the latest and highest gift", () => {
    const items = [
      donation("latest", 10, "Anonym", "2026-11-07T12:00:00.000Z"),
      donation("highest", 200, "Vera Mund", "2026-11-06T12:00:00.000Z"),
    ];

    assert.deepEqual(donationBadges(items, "latest"), ["Letzte Spende"]);
    assert.deepEqual(donationBadges(items, "highest"), ["Höchste Spende"]);
  });
});

describe("formatDonationWhen", () => {
  it("uses relative hours in German", () => {
    const now = Date.parse("2026-11-07T12:00:00.000Z");
    assert.equal(formatDonationWhen("2026-11-07T09:00:00.000Z", now), "3 Std");
  });
});

describe("donorInitial", () => {
  it("uses A for anonymous donors", () => {
    assert.equal(donorInitial("Anonym"), "A");
    assert.equal(donorInitial("Vera Mund"), "V");
  });
});
