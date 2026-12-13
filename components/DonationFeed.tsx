import {
  donationBadges,
  donorInitial,
  formatDonationWhen,
  sortDonations,
  type DonationSort,
  type PublicDonation,
} from "@/lib/donations";
import { ANONYMOUS_LABEL } from "@/lib/campaign";
import { formatEuroCompact } from "@/lib/money";

type DonationFeedProps = {
  donations: PublicDonation[];
  sort: DonationSort;
  showAll: boolean;
  onSort: (sort: DonationSort) => void;
  onToggleAll: () => void;
};

const PREVIEW_COUNT = 5;

export function DonationFeedList({
  donations,
  sort,
  showAll,
  onSort,
  onToggleAll,
}: DonationFeedProps) {
  if (donations.length === 0) {
    return <div className="don-empty">Gemeinsam starten wir die Spendenaktion 2027.</div>;
  }

  const ordered = sortDonations(donations, sort);
  const visible = showAll ? ordered : ordered.slice(0, PREVIEW_COUNT);

  return (
    <div className="don-feed">
      <div className="don-feed-head">
        {donations.length} {donations.length === 1 ? "kürzliche Spende" : "kürzliche Spenden"}
      </div>

      <ul className="don-feed-list">
        {visible.map((donation) => {
          const badges = donationBadges(donations, donation.checkoutId);
          const when = formatDonationWhen(donation.createdAt);
          const meta = [...badges, when].filter(Boolean).join(" · ");

          return (
            <li key={donation.checkoutId} className="don-feed-item">
              <span className="don-avatar" aria-hidden="true">
                {donorInitial(donation.displayName)}
              </span>
              <div>
                <div className="don-feed-name">{donation.displayName || ANONYMOUS_LABEL}</div>
                <div className="don-feed-meta">
                  <strong>{formatEuroCompact(donation.amountEur)}</strong>
                  {meta ? ` · ${meta}` : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="don-feed-actions">
        {donations.length > PREVIEW_COUNT ? (
          <button className="don-pill" type="button" onClick={onToggleAll}>
            {showAll ? "Weniger anzeigen" : "Alle anzeigen"}
          </button>
        ) : null}

        <button
          className="don-pill"
          type="button"
          aria-pressed={sort === "amount"}
          onClick={() => onSort(sort === "amount" ? "recent" : "amount")}
        >
          {sort === "amount" ? "Neueste zuerst" : "Absteigend nach Summe"}
        </button>
      </div>
    </div>
  );
}
