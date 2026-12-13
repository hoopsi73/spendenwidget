import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { isSumUpConfigured } from "./sumup";
import {
  summarizeDonations,
  visibleDonations,
  type DonationFeed,
  type PublicDonation,
} from "./donations";

const FILE_PATH = join(process.cwd(), "data", "donations.json");
const KV_KEY = "hdct:donations";

type SqlClient = {
  unsafe: (query: string, params?: unknown[]) => Promise<unknown>;
};

const globalStore = globalThis as typeof globalThis & {
  hdctDonations?: PublicDonation[];
  hdctSql?: SqlClient;
};

function postgresUrl(): string | undefined {
  return process.env.POSTGRES_URL?.trim() || process.env.DATABASE_URL?.trim();
}

function kvConfig(): { url: string; token: string } | null {
  const url = process.env.KV_REST_API_URL?.trim();
  const token = process.env.KV_REST_API_TOKEN?.trim();

  if (!url || !token) {
    return null;
  }

  return { url, token };
}

async function readFileStore(): Promise<PublicDonation[]> {
  try {
    const raw = await readFile(FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as PublicDonation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeFileStore(donations: PublicDonation[]): Promise<void> {
  await mkdir(dirname(FILE_PATH), { recursive: true });
  await writeFile(FILE_PATH, `${JSON.stringify(donations, null, 2)}\n`, "utf8");
}

async function kvGet(): Promise<PublicDonation[]> {
  const kv = kvConfig();

  if (!kv) {
    return [];
  }

  const response = await fetch(`${kv.url}/get/${encodeURIComponent(KV_KEY)}`, {
    headers: { Authorization: `Bearer ${kv.token}` },
    cache: "no-store",
  });

  if (!response.ok) {
    return [];
  }

  const payload = (await response.json()) as { result?: string | PublicDonation[] | null };
  if (!payload.result) {
    return [];
  }

  if (Array.isArray(payload.result)) {
    return payload.result;
  }

  try {
    const parsed = JSON.parse(payload.result) as PublicDonation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function kvSet(donations: PublicDonation[]): Promise<void> {
  const kv = kvConfig();

  if (!kv) {
    return;
  }

  await fetch(`${kv.url}/set/${encodeURIComponent(KV_KEY)}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${kv.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(donations),
  });
}

async function sqlClient(): Promise<SqlClient | null> {
  const url = postgresUrl();

  if (!url) {
    return null;
  }

  if (globalStore.hdctSql) {
    return globalStore.hdctSql;
  }

  const postgres = (await import("postgres")).default;
  const sql = postgres(url, {
    max: 1,
    ssl: "require",
    idle_timeout: 20,
    connect_timeout: 10,
  });

  await sql.unsafe(`
    CREATE TABLE IF NOT EXISTS donations (
      checkout_id TEXT PRIMARY KEY,
      amount_eur DOUBLE PRECISION NOT NULL,
      display_name TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  globalStore.hdctSql = sql as unknown as SqlClient;
  return globalStore.hdctSql;
}

async function postgresList(): Promise<PublicDonation[]> {
  const sql = await sqlClient();

  if (!sql) {
    return [];
  }

  const rows = (await sql.unsafe(
    `SELECT checkout_id, amount_eur, display_name, created_at
     FROM donations
     ORDER BY created_at DESC`,
  )) as Array<{
    checkout_id: string;
    amount_eur: number;
    display_name: string;
    created_at: Date | string;
  }>;

  return rows.map((row) => ({
    checkoutId: row.checkout_id,
    amountEur: Number(row.amount_eur),
    displayName: row.display_name,
    createdAt: new Date(row.created_at).toISOString(),
  }));
}

async function postgresUpsert(donation: PublicDonation): Promise<void> {
  const sql = await sqlClient();

  if (!sql) {
    return;
  }

  await sql.unsafe(
    `INSERT INTO donations (checkout_id, amount_eur, display_name, created_at)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (checkout_id) DO NOTHING`,
    [donation.checkoutId, donation.amountEur, donation.displayName, donation.createdAt],
  );
}

function memoryList(): PublicDonation[] {
  if (!globalStore.hdctDonations) {
    globalStore.hdctDonations = [];
  }

  return globalStore.hdctDonations;
}

export async function listDonations(): Promise<PublicDonation[]> {
  if (postgresUrl()) {
    return visibleDonations(await postgresList());
  }

  if (kvConfig()) {
    return visibleDonations(await kvGet());
  }

  if (!process.env.VERCEL) {
    return visibleDonations(await readFileStore());
  }

  return visibleDonations(memoryList());
}

export async function recordDonation(donation: PublicDonation): Promise<void> {
  if (postgresUrl()) {
    await postgresUpsert(donation);
    return;
  }

  if (kvConfig()) {
    const current = await kvGet();
    if (current.some((entry) => entry.checkoutId === donation.checkoutId)) {
      return;
    }
    await kvSet([donation, ...current]);
    return;
  }

  if (!process.env.VERCEL) {
    const current = await readFileStore();
    if (current.some((entry) => entry.checkoutId === donation.checkoutId)) {
      return;
    }
    await writeFileStore([donation, ...current]);
    return;
  }

  const current = memoryList();
  if (current.some((entry) => entry.checkoutId === donation.checkoutId)) {
    return;
  }
  current.unshift(donation);
}

export async function getDonationFeed(): Promise<DonationFeed> {
  const donations = await listDonations();
  const summary = summarizeDonations(donations);

  return {
    ...summary,
    preview: !isSumUpConfigured() && donations.length === 0,
    donations,
  };
}
