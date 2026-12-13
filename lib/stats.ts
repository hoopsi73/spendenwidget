import { CAMPAIGN_GOAL_EUR } from "./campaign";

export type DonationStats = {
  totalEur: number;
  donationCount: number;
  goalEur: number;
  preview: boolean;
};

export async function getDonationStats(): Promise<DonationStats> {
  return {
    totalEur: 0,
    donationCount: 0,
    goalEur: CAMPAIGN_GOAL_EUR,
    preview: true,
  };
}

export function progressPercent(totalEur: number, goalEur: number): number {
  if (goalEur <= 0) {
    return 0;
  }

  return Math.min(100, Math.max(0, Math.round((totalEur / goalEur) * 100)));
}
