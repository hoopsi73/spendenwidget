import { connection } from "next/server";
import { recordDonation } from "@/lib/donations-store";
import { getPaidCheckout, isCheckoutId } from "@/lib/sumup";

function extractCheckoutId(body: unknown): string | null {
  if (typeof body !== "object" || body === null) {
    return null;
  }

  const record = body as Record<string, unknown>;
  const nested =
    typeof record.payload === "object" && record.payload !== null
      ? (record.payload as Record<string, unknown>)
      : {};
  const candidates = [record.id, record.checkout_id, record.checkoutId, nested.id, nested.checkout_id];

  for (const candidate of candidates) {
    if (typeof candidate === "string" && isCheckoutId(candidate)) {
      return candidate;
    }
  }

  return null;
}

export async function POST(request: Request) {
  await connection();

  let body: unknown = null;

  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const checkoutId = extractCheckoutId(body);

  if (!checkoutId) {
    return Response.json({ ok: true, ignored: true });
  }

  try {
    const paid = await getPaidCheckout(checkoutId);

    if (paid) {
      await recordDonation(paid);
    }
  } catch {
    return Response.json({ error: "Webhook konnte nicht verarbeitet werden." }, { status: 502 });
  }

  return Response.json({ ok: true });
}
