import { connection } from "next/server";
import { getDonationFeed, recordDonation } from "@/lib/donations-store";
import { sortDonations, type DonationSort } from "@/lib/donations";
import { getPaidCheckout, isCheckoutId } from "@/lib/sumup";

export async function GET(request: Request) {
  await connection();

  const url = new URL(request.url);
  const sort: DonationSort = url.searchParams.get("sort") === "amount" ? "amount" : "recent";
  const feed = await getDonationFeed();

  return Response.json({
    ...feed,
    donations: sortDonations(feed.donations, sort),
  });
}

export async function POST(request: Request) {
  await connection();

  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const checkoutId =
    typeof body === "object" && body !== null && "checkoutId" in body
      ? String((body as { checkoutId?: unknown }).checkoutId)
      : "";

  if (!isCheckoutId(checkoutId)) {
    return Response.json({ error: "Ungültige Checkout-ID." }, { status: 400 });
  }

  try {
    const paid = await getPaidCheckout(checkoutId);

    if (!paid) {
      return Response.json({ error: "Die Spende ist noch nicht bestätigt." }, { status: 409 });
    }

    await recordDonation(paid);
    return Response.json({ ok: true });
  } catch {
    return Response.json(
      { error: "Die Spende konnte nicht gespeichert werden." },
      { status: 502 },
    );
  }
}
