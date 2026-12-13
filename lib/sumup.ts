import { publicDonorLabel, type CheckoutInput } from "./checkout";
import { publicNameFromDescription } from "./donations";

const SUMUP_CHECKOUTS_URL = "https://api.sumup.com/v0.1/checkouts";

export const CHECKOUT_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CheckoutStatus = "PENDING" | "FAILED" | "PAID" | "EXPIRED";

export type CheckoutCreation =
  | {
      preview: true;
      message: string;
    }
  | {
      preview: false;
      checkoutId: string;
    };

export const PREVIEW_CHECKOUT_MESSAGE =
  "Die Vorschau ist noch nicht mit dem SumUp-Konto des Vereins verbunden. Es wird keine Zahlung ausgelöst. Betrag und Namensauswahl sind für den späteren Checkout vorbereitet.";

export function isCheckoutId(value: string): boolean {
  return CHECKOUT_ID_PATTERN.test(value);
}

export function isSumUpConfigured(): boolean {
  return Boolean(process.env.SUMUP_API_KEY && process.env.SUMUP_MERCHANT_CODE);
}

export type GooglePayConfig = {
  merchantId: string;
  merchantName: string;
};

export function getGooglePayConfig(): GooglePayConfig | null {
  const merchantId = process.env.GOOGLE_PAY_MERCHANT_ID?.trim();

  if (!merchantId) {
    return null;
  }

  return {
    merchantId,
    merchantName: process.env.GOOGLE_PAY_MERCHANT_NAME?.trim() || "HDCT Spendenaktion",
  };
}

type SumUpCheckoutResponse = {
  id?: string;
  status?: CheckoutStatus;
  amount?: number;
  description?: string;
  date?: string;
  merchant_code?: string;
  message?: string;
};

export type PaidCheckout = {
  checkoutId: string;
  amountEur: number;
  displayName: string;
  createdAt: string;
};

export async function createCheckout(options: {
  donation: CheckoutInput;
  checkoutReference: string;
  redirectUrl: string;
  returnUrl: string;
}): Promise<CheckoutCreation> {
  const apiKey = process.env.SUMUP_API_KEY;
  const merchantCode = process.env.SUMUP_MERCHANT_CODE;

  if (!apiKey || !merchantCode) {
    return {
      preview: true,
      message: PREVIEW_CHECKOUT_MESSAGE,
    };
  }

  const response = await fetch(SUMUP_CHECKOUTS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: options.donation.amount,
      currency: "EUR",
      checkout_reference: options.checkoutReference,
      description: `HDCT Spende 2027 · ${publicDonorLabel(options.donation)}`,
      merchant_code: merchantCode,
      redirect_url: options.redirectUrl,
      return_url: options.returnUrl,
    }),
  });

  let payload: SumUpCheckoutResponse = {};

  try {
    payload = (await response.json()) as SumUpCheckoutResponse;
  } catch {
    payload = {};
  }

  if (!response.ok || !payload.id || !isCheckoutId(payload.id)) {
    throw new Error("SumUp Checkout konnte nicht erstellt werden.");
  }

  return {
    preview: false,
    checkoutId: payload.id,
  };
}

async function retrieveCheckout(checkoutId: string): Promise<SumUpCheckoutResponse | null> {
  const apiKey = process.env.SUMUP_API_KEY;

  if (!apiKey || !isCheckoutId(checkoutId)) {
    return null;
  }

  const response = await fetch(`${SUMUP_CHECKOUTS_URL}/${checkoutId}`, {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("SumUp Checkout konnte nicht gelesen werden.");
  }

  return (await response.json()) as SumUpCheckoutResponse;
}

export async function getCheckoutStatus(
  checkoutId: string,
): Promise<CheckoutStatus | null> {
  const payload = await retrieveCheckout(checkoutId);
  return payload?.status ?? null;
}

export async function getPaidCheckout(checkoutId: string): Promise<PaidCheckout | null> {
  const payload = await retrieveCheckout(checkoutId);
  const merchantCode = process.env.SUMUP_MERCHANT_CODE?.trim();

  if (!payload || payload.status !== "PAID" || !payload.id) {
    return null;
  }

  if (merchantCode && payload.merchant_code && payload.merchant_code !== merchantCode) {
    return null;
  }

  const amountEur = Number(payload.amount);

  if (!Number.isFinite(amountEur) || amountEur <= 0) {
    return null;
  }

  return {
    checkoutId: payload.id,
    amountEur,
    displayName: publicNameFromDescription(payload.description),
    createdAt: payload.date ? new Date(payload.date).toISOString() : new Date().toISOString(),
  };
}
