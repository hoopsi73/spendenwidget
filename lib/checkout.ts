import {
  DISPLAY_NAME_MAX_LENGTH,
  MAX_AMOUNT_EUR,
  MIN_AMOUNT_EUR,
} from "./campaign";
import { hasAtMostTwoDecimals, roundEuro } from "./money";

export type Visibility = "anonymous" | "named";

export type CheckoutInput = {
  amount: number;
  visibility: Visibility;
  displayName: string;
};

export type ParseResult =
  | { ok: true; value: CheckoutInput }
  | { ok: false; error: string };

function asRecord(input: unknown): Record<string, unknown> | null {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return null;
  }

  return input as Record<string, unknown>;
}

function sanitizeDisplayName(value: string): string {
  return value.replace(/[\u0000-\u001F\u007F]/g, "").trim();
}

export function parseCheckoutInput(input: unknown): ParseResult {
  const data = asRecord(input);

  if (!data) {
    return { ok: false, error: "Ungültige Anfrage." };
  }

  const amount = typeof data.amount === "number" ? data.amount : Number(data.amount);

  if (!Number.isFinite(amount) || amount < MIN_AMOUNT_EUR || amount > MAX_AMOUNT_EUR) {
    return {
      ok: false,
      error: `Bitte einen Betrag zwischen ${MIN_AMOUNT_EUR} und ${MAX_AMOUNT_EUR} Euro wählen.`,
    };
  }

  if (!hasAtMostTwoDecimals(amount)) {
    return { ok: false, error: "Bitte höchstens zwei Nachkommastellen angeben." };
  }

  const visibility = data.visibility;

  if (visibility !== "anonymous" && visibility !== "named") {
    return { ok: false, error: "Bitte die öffentliche Namensanzeige wählen." };
  }

  const rawName = typeof data.displayName === "string" ? data.displayName : "";
  const displayName = sanitizeDisplayName(rawName);

  if (visibility === "named") {
    if (!displayName) {
      return { ok: false, error: "Bitte einen öffentlich angezeigten Namen angeben." };
    }

    if (displayName.length > DISPLAY_NAME_MAX_LENGTH) {
      return {
        ok: false,
        error: `Der Name darf höchstens ${DISPLAY_NAME_MAX_LENGTH} Zeichen haben.`,
      };
    }
  }

  return {
    ok: true,
    value: {
      amount: roundEuro(amount),
      visibility,
      displayName: visibility === "named" ? displayName : "",
    },
  };
}

export function publicDonorLabel(input: CheckoutInput): string {
  return input.visibility === "named" ? input.displayName : "Anonym";
}
