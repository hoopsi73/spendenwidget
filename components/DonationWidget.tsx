"use client";

import { FormEvent, MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  CAMPAIGN_GOAL_EUR,
  DEFAULT_AMOUNT_EUR,
  DISPLAY_NAME_MAX_LENGTH,
  PRESET_AMOUNTS,
  SHARE_TEXT,
  SHARE_TITLE,
} from "@/lib/campaign";
import { formatEuro, formatEuroCompact } from "@/lib/money";
import { progressPercent } from "@/lib/stats";
import type { DonationFeed, DonationSort } from "@/lib/donations";
import type { Visibility } from "@/lib/checkout";
import { SumUpPayment } from "@/components/SumUpPayment";
import { DonationFeedList } from "@/components/DonationFeed";

const INITIAL_FEED: DonationFeed = {
  totalEur: 0,
  donationCount: 0,
  goalEur: CAMPAIGN_GOAL_EUR,
  preview: true,
  donations: [],
};

function donationCountLabel(count: number): string {
  if (count === 1) {
    return "1 bestätigte Spende";
  }

  return `${new Intl.NumberFormat("de-AT").format(count)} bestätigte Spenden`;
}

export function DonationWidget() {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [stats, setStats] = useState<DonationFeed>(INITIAL_FEED);
  const [sort, setSort] = useState<DonationSort>("recent");
  const [showAll, setShowAll] = useState(false);
  const [amount, setAmount] = useState(String(DEFAULT_AMOUNT_EUR));
  const [visibility, setVisibility] = useState<Visibility>("anonymous");
  const [displayName, setDisplayName] = useState("");
  const [status, setStatus] = useState("");
  const [shareStatus, setShareStatus] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState<"details" | "payment">("details");
  const [checkoutId, setCheckoutId] = useState<string | null>(null);
  const [googlePay, setGooglePay] = useState<{
    merchantId: string;
    merchantName: string;
  } | null>(null);

  const numericAmount = Number(amount) || 0;
  const percent = progressPercent(stats.totalEur, stats.goalEur);
  const named = visibility === "named";

  const summaryAmount = useMemo(() => formatEuro(numericAmount), [numericAmount]);

  useEffect(() => {
    let cancelled = false;

    async function loadStats() {
      try {
        const response = await fetch("/api/donations");
        if (!response.ok) {
          return;
        }

        const data = (await response.json()) as DonationFeed;
        if (!cancelled) {
          setStats(data);
        }
      } catch {
        // Preview values stay visible if live totals are not available yet.
      }
    }

    void loadStats();

    return () => {
      cancelled = true;
    };
  }, []);

  function resetPayment() {
    setStep("details");
    setCheckoutId(null);
    setGooglePay(null);
    setSubmitting(false);
  }

  function openDialog() {
    setStatus("");
    resetPayment();
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    resetPayment();
    dialogRef.current?.close();
  }

  function handleDialogClick(event: MouseEvent<HTMLDialogElement>) {
    if (event.target !== dialogRef.current) {
      return;
    }

    const rect = dialogRef.current.getBoundingClientRect();
    const outside =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;

    if (outside) {
      closeDialog();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!event.currentTarget.reportValidity()) {
      return;
    }

    setSubmitting(true);
    setStatus("");

    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: numericAmount,
          visibility,
          displayName,
        }),
      });

      const data = (await response.json()) as {
        preview?: boolean;
        message?: string;
        checkoutId?: string;
        googlePay?: { merchantId: string; merchantName: string } | null;
        error?: string;
      };

      if (!response.ok) {
        setStatus(data.error ?? "Die Spende konnte nicht vorbereitet werden.");
        return;
      }

      if (data.checkoutId) {
        setCheckoutId(data.checkoutId);
        setGooglePay(data.googlePay ?? null);
        setStep("payment");
        setStatus("");
        return;
      }

      setStatus(data.message ?? "Die Vorschau ist noch nicht mit SumUp verbunden.");
    } catch {
      setStatus("Die Verbindung zum Server ist fehlgeschlagen. Bitte erneut versuchen.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleShare() {
    const share = {
      title: SHARE_TITLE,
      text: SHARE_TEXT,
      url: `${window.location.href.split("#")[0]}#hdct-donations`,
    };

    try {
      if (navigator.share) {
        await navigator.share(share);
        return;
      }

      await navigator.clipboard.writeText(share.url);
      setShareStatus("Link zur Spendenaktion kopiert.");
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }

      setShareStatus(`Link zur Aktion: ${share.url}`);
    }
  }

  return (
    <>
      <section id="hdct-donations" aria-label="Spendenaktion 2027">
        <div className="don-online">
          <div className="don-wrap">
            <div>
              <span className="don-eyebrow">Spenden online</span>

              <h1>
                Gemeinsam laut.
                <br />
                Gemeinsam helfen.
              </h1>

              <p className="don-intro">
                Wir sammeln für Menschen und ihre Familien in Österreich.
                Jeder Beitrag bewegt etwas. Unser gemeinsames Spendenziel für 2027:{" "}
                <strong>{formatEuroCompact(CAMPAIGN_GOAL_EUR)}.</strong>
              </p>

              <p className="don-note">
                Einmalig spenden. Öffentlich anonym oder mit Namen.
                <br />
                Dein Eintrag bleibt 365 Tage sichtbar.
              </p>
            </div>

            <div className="don-card">
            <span className="don-badge">SPENDENAKTION 2027</span>

            <div className="don-progress">
              <div
                className="don-ring"
                style={{ ["--p" as string]: percent }}
                aria-label={`${percent} Prozent des Spendenziels`}
              >
                {percent} %
              </div>

              <div>
                <div className="don-total">{formatEuroCompact(stats.totalEur)} gesammelt</div>
                <div className="don-muted">
                  Spendenziel: <strong>{formatEuroCompact(stats.goalEur)}</strong>
                  <br />
                  {donationCountLabel(stats.donationCount)}
                </div>
              </div>
            </div>

            <div
              className="don-track"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={stats.goalEur}
              aria-valuenow={stats.totalEur}
              aria-label="Gesammelte Spenden"
            >
              <span className="don-track-fill" style={{ width: `${percent}%` }} />
            </div>

            <button className="don-primary" type="button" onClick={openDialog}>
              Jetzt spenden <span aria-hidden="true">↗</span>
            </button>

            <button className="don-secondary" type="button" onClick={() => void handleShare()}>
              Aktion teilen
            </button>

            <p className="don-small" role="status">
              {shareStatus}
            </p>

            <DonationFeedList
              donations={stats.donations}
              sort={sort}
              showAll={showAll}
              onSort={(next) => {
                setSort(next);
                setShowAll(false);
              }}
              onToggleAll={() => setShowAll((current) => !current)}
            />

            <div className="don-footnote">
              {stats.preview
                ? "Ansichtskopie · Noch keine Live-Spendendaten."
                : "Bestätigte Spenden nach erfolgreicher Zahlung."}
              <br />
              Zahlung powered by SumUp.
            </div>
          </div>
          </div>
        </div>

        <div className="don-onsite">
          <span className="don-eyebrow">Spenden vor Ort</span>

          <div className="don-solo">
            <figure className="don-solo-photo">
              <Image
                src="/sumup-solo.jpg"
                alt="Kontaktlos spenden mit dem SumUp Solo"
                width={900}
                height={1350}
                sizes="(max-width: 850px) 100vw, 560px"
                priority
              />
            </figure>

            <div className="don-solo-copy">
              <span className="don-eyebrow">SumUp Solo</span>
              <h2>
                Spenden überall.
                <br />
                Einfach entgegennehmen.
              </h2>
              <p>
                Mit dem SumUp Solo Spenden überall einfach entgegennehmen – dank WLAN und
                integriertem 4G.
              </p>
              <p>Kein kompliziertes Setup: per USB-C aufladen, einschalten und loslegen.</p>
              <p>
                Mobil, flexibel und sofort bereit, um Spenden zu sammeln – wo immer du bist.
              </p>
            </div>
          </div>

          <p className="don-solo-note">
            Für eine erfolgreiche Testzahlung mit reibungsloser Authentifizierung verwende die
            Visa-Testkartennummer 4200 0000 0000 0091, eine beliebige dreistellige CVV (z. B. 123),
            ein Ablaufdatum in der Zukunft (z. B. 12/30) und einen beliebigen Karteninhabernamen.
            Bei Fragen an{" "}
            <a href="mailto:hubert@schagerl.cc">hubert@schagerl.cc</a>
          </p>
        </div>
      </section>

      <dialog
        ref={dialogRef}
        id="don-dialog"
        aria-labelledby="don-heading"
        className={step === "payment" ? "don-dialog-pay" : undefined}
        onClick={handleDialogClick}
      >
        <button className="don-close" aria-label="Schließen" type="button" onClick={closeDialog}>
          ×
        </button>

        <span className="don-badge">EINMALIGE SPENDE · 2027</span>

        <h2 id="don-heading">Deine Hilfe zählt.</h2>

        <p className="don-dialog-lead">Unterstütze Menschen und ihre Familien.</p>

        {step === "payment" && checkoutId ? (
          <div className="don-pay">
            <div className="don-summary">
              <span>Einmalige Spende</span>
              <span>{summaryAmount}</span>
            </div>

            <SumUpPayment
              checkoutId={checkoutId}
              amount={numericAmount}
              googlePay={googlePay}
              onPaid={() => {
                void fetch("/api/donations", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ checkoutId }),
                }).finally(() => {
                  router.push("/danke");
                });
              }}
              onError={setStatus}
            />

            {status ? (
              <div role="status" className="don-status">
                {status}
              </div>
            ) : null}

            <button className="don-secondary" type="button" onClick={resetPayment}>
              Betrag oder Namen ändern
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
          <div className="don-amounts" aria-label="Spendenbetrag wählen">
            {PRESET_AMOUNTS.map((preset) => (
              <button
                key={preset}
                type="button"
                data-amount={preset}
                aria-pressed={numericAmount === preset}
                onClick={() => setAmount(String(preset))}
              >
                {preset} €
              </button>
            ))}
          </div>

          <label className="don-label" htmlFor="don-amount">
            Dein Spendenbetrag in Euro
          </label>

          <input
            id="don-amount"
            name="amount"
            type="number"
            min={1}
            max={100000}
            step={0.01}
            value={amount}
            required
            inputMode="decimal"
            onChange={(event) => setAmount(event.target.value)}
          />

          <fieldset>
            <legend>Wie möchtest du öffentlich erscheinen?</legend>

            <label className="don-radio">
              <input
                type="radio"
                name="visibility"
                value="anonymous"
                checked={visibility === "anonymous"}
                onChange={() => setVisibility("anonymous")}
              />
              Anonym spenden
            </label>

            <label className="don-radio">
              <input
                type="radio"
                name="visibility"
                value="named"
                checked={visibility === "named"}
                onChange={() => setVisibility("named")}
              />
              Mit Namen spenden
            </label>
          </fieldset>

          <div hidden={!named}>
            <label className="don-label" htmlFor="don-name">
              Öffentlich angezeigter Name
            </label>

            <input
              id="don-name"
              name="displayName"
              type="text"
              maxLength={DISPLAY_NAME_MAX_LENGTH}
              autoComplete="name"
              placeholder="Dein Name oder Firmenname"
              value={displayName}
              required={named}
              onChange={(event) => setDisplayName(event.target.value)}
            />
          </div>

          <p className="don-small">
            Deine bestätigte Spende wird mit Betrag und gewählter Namensanzeige 365 Tage
            veröffentlicht. „Anonym“ betrifft die öffentliche Anzeige; für die Zahlung können
            persönliche Daten erforderlich sein.
          </p>

          <div className="don-summary">
            <span>Einmalige Spende</span>
            <span>{summaryAmount}</span>
          </div>

          <button type="submit" className="don-primary" disabled={submitting}>
            {submitting ? "Wird vorbereitet…" : "Weiter zur Zahlung"}
          </button>

          {status ? (
            <div role="status" className="don-status">
              {status}
            </div>
          ) : null}

          <p className="don-legal">Keine Abonnements.</p>
          </form>
        )}
      </dialog>
    </>
  );
}
