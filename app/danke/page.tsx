import Link from "next/link";

export const metadata = {
  title: "Danke für deine Spende · Spendenaktion 2027",
};

export default function ThanksPage() {
  return (
    <main className="thanks-page">
      <div className="thanks-card">
        <span className="don-badge">Spendenaktion · 2027</span>
        <h1>Danke.</h1>
        <p>
          Wenn die Zahlung bestätigt ist, erscheint deine Spende mit Betrag und gewählter
          Namensanzeige in der Spendenaktion.
        </p>
        <p>
          <Link href="/">Zurück zur Spendenaktion</Link>
        </p>
      </div>
    </main>
  );
}
