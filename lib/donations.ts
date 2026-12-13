import {
  ANONYMOUS_LABEL,
  CAMPAIGN_GOAL_EUR,
  DISPLAY_NAME_MAX_LENGTH,
  DONATION_DESCRIPTION_PREFIX,
  DONATION_VISIBLE_DAYS,
} from "./campaign";

export type PublicDonation = {
  checkoutId: string;
  amountEur: number;
  displayName: string;
  createdAt: string;
};

export type DonationFeed = {
  totalEur: number;
  donationCount: number;
  goalEur: number;
  preview: boolean;
  donations: PublicDonation[];
};

export type DonationSort = "recent" | "amount";

export function publicNameFromDescription(description: string | undefined): string {
  const raw = description?.trim() ?? "";
  const withoutPrefix = raw.startsWith(DONATION_DESCRIPTION_PREFIX)
    ? raw.slice(DONATION_DESCRIPTION_PREFIX.length).trim()
    : raw;
  const name = withoutPrefix.replace(/[\u0000-\u001F\u007F]/g, "").trim();

  if (!name) {
    return ANONYMOUS_LABEL;
  }

  return name.slice(0, DISPLAY_NAME_MAX_LENGTH);
}

export function isWithinVisibleWindow(createdAt: string, now = Date.now()): boolean {
  const created = Date.parse(createdAt);

  if (!Number.isFinite(created)) {
    return false;
  }

  const maxAgeMs = DONATION_VISIBLE_DAYS * 24 * 60 * 60 * 1000;
  return now - created <= maxAgeMs;
}

export function visibleDonations(
  donations: PublicDonation[],
  now = Date.now(),
): PublicDonation[] {
  return donations.filter((donation) => isWithinVisibleWindow(donation.createdAt, now));
}

export function sortDonations(
  donations: PublicDonation[],
  sort: DonationSort,
): PublicDonation[] {
  const copy = [...donations];

  if (sort === "amount") {
    copy.sort((a, b) => b.amountEur - a.amountEur || Date.parse(b.createdAt) - Date.parse(a.createdAt));
    return copy;
  }

  copy.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return copy;
}

export function summarizeDonations(donations: PublicDonation[]): {
  totalEur: number;
  donationCount: number;
  goalEur: number;
} {
  const visible = visibleDonations(donations);

  return {
    totalEur: Math.round(visible.reduce((sum, donation) => sum + donation.amountEur, 0) * 100) / 100,
    donationCount: visible.length,
    goalEur: CAMPAIGN_GOAL_EUR,
  };
}

export function formatDonationWhen(createdAt: string, now = Date.now()): string {
  const created = Date.parse(createdAt);

  if (!Number.isFinite(created)) {
    return "";
  }

  const diffMs = Math.max(0, now - created);
  const diffMin = Math.round(diffMs / 60_000);

  if (diffMin < 1) {
    return "gerade eben";
  }

  if (diffMin < 60) {
    return `${diffMin} Min`;
  }

  const hours = Math.round(diffMin / 60);

  if (hours < 24) {
    return `${hours} Std`;
  }

  const days = Math.round(hours / 24);

  if (days < 14) {
    return `${days} ${days === 1 ? "Tag" : "Tage"}`;
  }

  return new Intl.DateTimeFormat("de-AT", {
    day: "numeric",
    month: "short",
  }).format(new Date(created));
}

export function donationBadges(
  donations: PublicDonation[],
  checkoutId: string,
): string[] {
  if (donations.length === 0) {
    return [];
  }

  const latest = sortDonations(donations, "recent")[0];
  const highest = sortDonations(donations, "amount")[0];
  const badges: string[] = [];

  if (latest?.checkoutId === checkoutId) {
    badges.push("Letzte Spende");
  }

  if (highest?.checkoutId === checkoutId) {
    badges.push("Höchste Spende");
  }

  return badges;
}

export function donorInitial(displayName: string): string {
  if (!displayName || displayName === ANONYMOUS_LABEL) {
    return "A";
  }

  const letter = displayName.trim().charAt(0);

  return letter ? letter.toLocaleUpperCase("de-AT") : "A";
}
