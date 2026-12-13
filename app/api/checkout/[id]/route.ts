import { connection } from "next/server";
import { getCheckoutStatus, isCheckoutId } from "@/lib/sumup";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  await connection();

  const { id } = await params;

  if (!isCheckoutId(id)) {
    return Response.json({ error: "Ungültige Checkout-ID." }, { status: 400 });
  }

  try {
    const status = await getCheckoutStatus(id);

    if (!status) {
      return Response.json({ error: "Checkout nicht gefunden." }, { status: 404 });
    }

    return Response.json({ status });
  } catch {
    return Response.json(
      { error: "Der Zahlungsstatus konnte nicht geprüft werden." },
      { status: 502 },
    );
  }
}
