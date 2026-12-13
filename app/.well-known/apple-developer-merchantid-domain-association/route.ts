import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { connection } from "next/server";

export async function GET() {
  await connection();

  const fromEnv = process.env.APPLE_PAY_DOMAIN_ASSOCIATION?.trim();

  if (fromEnv) {
    return new Response(fromEnv, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "public, max-age=3600",
      },
    });
  }

  try {
    const filePath = join(
      process.cwd(),
      "public",
      ".well-known",
      "apple-developer-merchantid-domain-association",
    );
    const body = await readFile(filePath);

    return new Response(body, {
      headers: {
        "Content-Type": "application/octet-stream",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return new Response("Apple-Pay-Domainprüfung ist noch nicht hinterlegt.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
