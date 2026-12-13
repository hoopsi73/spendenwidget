"use client";

import { useEffect, useRef } from "react";

const SUMUP_SDK_SRC = "https://gateway.sumup.com/gateway/ecom/card/v2/sdk.js";

type SumUpResponseType = "sent" | "invalid" | "auth-screen" | "error" | "success" | "fail";

type SumUpCardInstance = {
  submit: () => void;
  unmount: () => void;
  update: (config: Record<string, unknown>) => void;
};

type SumUpCardApi = {
  mount: (config: {
    id: string;
    checkoutId: string;
    locale?: string;
    country?: string;
    donateSubmitButton?: boolean;
    showEmail?: boolean;
    showFooter?: boolean;
    amount?: string;
    currency?: string;
    googlePay?: { merchantId: string; merchantName: string };
    onResponse?: (type: SumUpResponseType, body: unknown) => void;
  }) => SumUpCardInstance;
};

declare global {
  interface Window {
    SumUpCard?: SumUpCardApi;
  }
}

async function loadSumUpSdk(): Promise<SumUpCardApi> {
  if (window.SumUpCard) {
    return window.SumUpCard;
  }

  await new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SUMUP_SDK_SRC}"]`);

    if (existing) {
      existing.addEventListener("load", () => resolve(), { once: true });
      existing.addEventListener("error", () => reject(new Error("SumUp SDK konnte nicht geladen werden.")), {
        once: true,
      });
      return;
    }

    const script = document.createElement("script");
    script.src = SUMUP_SDK_SRC;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("SumUp SDK konnte nicht geladen werden."));
    document.body.appendChild(script);
  });

  if (!window.SumUpCard) {
    throw new Error("SumUp SDK konnte nicht geladen werden.");
  }

  return window.SumUpCard;
}

async function waitForPaid(checkoutId: string): Promise<boolean> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const response = await fetch(`/api/checkout/${checkoutId}`, { cache: "no-store" });

    if (!response.ok) {
      return false;
    }

    const data = (await response.json()) as { status?: string };

    if (data.status === "PAID") {
      return true;
    }

    if (data.status === "FAILED" || data.status === "EXPIRED") {
      return false;
    }

    await new Promise((resolve) => {
      window.setTimeout(resolve, 800);
    });
  }

  return false;
}

type SumUpPaymentProps = {
  checkoutId: string;
  amount: number;
  googlePay?: { merchantId: string; merchantName: string } | null;
  onPaid: () => void;
  onError: (message: string) => void;
};

export function SumUpPayment({
  checkoutId,
  amount,
  googlePay,
  onPaid,
  onError,
}: SumUpPaymentProps) {
  const onPaidRef = useRef(onPaid);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onPaidRef.current = onPaid;
    onErrorRef.current = onError;
  }, [onError, onPaid]);

  useEffect(() => {
    const containerId = `sumup-card-${checkoutId}`;
    let cancelled = false;
    let card: SumUpCardInstance | undefined;

    async function mountWidget() {
      try {
        const sdk = await loadSumUpSdk();

        if (cancelled) {
          return;
        }

        card = sdk.mount({
          id: containerId,
          checkoutId,
          locale: "de-AT",
          country: "AT",
          donateSubmitButton: true,
          showEmail: true,
          showFooter: true,
          amount: String(amount),
          currency: "EUR",
          ...(googlePay ? { googlePay } : {}),
          onResponse: (type) => {
            if (type === "success") {
              void waitForPaid(checkoutId).then((paid) => {
                if (cancelled) {
                  return;
                }

                if (paid) {
                  onPaidRef.current();
                  return;
                }

                onErrorRef.current(
                  "Die Zahlung ist noch nicht bestätigt. Bitte den Status in SumUp prüfen oder erneut versuchen.",
                );
              });
              return;
            }

            if (type === "fail") {
              onErrorRef.current("Die Zahlung wurde abgebrochen oder ist abgelaufen.");
            }

            if (type === "error") {
              onErrorRef.current("Die Zahlung ist fehlgeschlagen. Bitte Karte prüfen und erneut versuchen.");
            }
          },
        });

        if (cancelled) {
          card.unmount();
        }
      } catch {
        if (!cancelled) {
          onErrorRef.current("Das SumUp-Zahlungsformular konnte nicht geladen werden.");
        }
      }
    }

    void mountWidget();

    return () => {
      cancelled = true;
      card?.unmount();
    };
  }, [amount, checkoutId, googlePay]);

  return <div id={`sumup-card-${checkoutId}`} className="don-sumup" />;
}
