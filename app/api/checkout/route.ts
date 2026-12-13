import { parseCheckoutInput } from "@/lib/checkout";
import { getRequestOrigin } from "@/lib/origin";
import { createCheckout, getGooglePayConfig } from "@/lib/sumup";

export async function POST(request: Request) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }

  const parsed = parseCheckoutInput(body);

  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  try {
    const origin = getRequestOrigin(request);
    const checkout = await createCheckout({
      donation: parsed.value,
      checkoutReference: `hdct-2027-${crypto.randomUUID()}`,
      redirectUrl: `${origin}/danke`,
      returnUrl: `${origin}/api/webhooks/sumup`,
    });

    if (checkout.preview) {
      return Response.json({
        preview: true,
        message: checkout.message,
      });
    }

    return Response.json({
      preview: false,
      checkoutId: checkout.checkoutId,
      googlePay: getGooglePayConfig(),
    });
  } catch {
    return Response.json(
      {
        error:
          "Der SumUp-Checkout konnte gerade nicht gestartet werden. Bitte später erneut versuchen.",
      },
      { status: 502 },
    );
  }
}
