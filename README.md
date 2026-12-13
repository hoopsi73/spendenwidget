# HDCT Spendenwidget

React-/Next.js-Spendenwidget für die Charity-Tour 2027.

Das Widget übernimmt das vorhandene Design (Einmalspende, anonym oder mit Namen, Ziel 500.000 €). Die Zahlung läuft über das **eingebettete SumUp Payment Widget** im Spendendialog. Ohne API-Schlüssel bleibt die Vorschau aktiv: Betrag und Namenswahl werden vorbereitet, es wird keine Zahlung ausgelöst.

## Starten

```bash
npm install
npm run dev
```

Öffne [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run lint
npm run build
```

## SumUp-Sandbox (kommt später)

Den geheimen API-Key **nicht** ins Frontend oder ins Repository schreiben. In Vercel unter *Project → Settings → Environment Variables* setzen:

| Variable | Bedeutung |
| --- | --- |
| `SUMUP_API_KEY` | Sandbox- bzw. Live-API-Key aus dem SumUp-Dashboard |
| `SUMUP_MERCHANT_CODE` | Merchant Code des Vereinskontos |

Wenn beide Werte gesetzt sind, erstellt `POST /api/checkout` serverseitig einen Checkout und das Payment Widget erscheint im Dialog. Die Kartendaten gehen direkt an SumUp, nicht durch unser Backend. Nach bestätigter Zahlung (`status: PAID`) folgt `/danke`.

## Google Pay und Apple Pay

Das sind **Wallets**, nicht Chrome-Autofill. Beide werden in SumUp unter **Entwicklereinstellungen → Zahlungs-Wallets** vorbereitet. Domain: `spendenwidget.vercel.app` (plus jede eigene Domain).

### Google Pay (Chrome / Android)

1. In SumUp **Zahlungs-Wallets** die Domain eintragen.
2. Bei Google ein [Pay-Business-Konto](https://pay.google.com/business/console) anlegen, Website hinzufügen, für Production freigeben. Die **Google `merchantId`** ist nicht der SumUp-Code `MQE67CCH`.
3. In Vercel setzen:

| Variable | Bedeutung |
| --- | --- |
| `GOOGLE_PAY_MERCHANT_ID` | ID aus der Google Pay Console |
| `GOOGLE_PAY_MERCHANT_NAME` | Anzeigename, z. B. `HDCT Spendenaktion` |

4. Redeploy. Der Button erscheint im Widget in Chrome, sobald Google die Domain freigegeben hat.

Für Screenshots zur Google-Freigabe an die Live-URL `#sumup-widget:google-pay-demo-mode` anhängen. Lokal in Chrome geht Google Pay nicht.

### Apple Pay (Safari / iPhone)

1. In SumUp **Zahlungs-Wallets → Apple Pay → Domain hinzufügen**.
2. Die Verifikationsdatei herunterladen.
3. Entweder den Dateiinhalt als `APPLE_PAY_DOMAIN_ASSOCIATION` in Vercel speichern oder die Datei nach `public/.well-known/apple-developer-merchantid-domain-association` legen (ohne Endung).
4. Prüfen: `https://spendenwidget.vercel.app/.well-known/apple-developer-merchantid-domain-association`
5. In SumUp die Domain verifizieren.

Apple Pay erscheint in **Safari auf dem iPhone/Mac**, nicht in Chrome. Testmodus und Live brauchen jeweils eine verifizierte Domain.

Bestätigte Zahlungen (`status: PAID`) erscheinen öffentlich mit Betrag und gewählter Namensanzeige, 365 Tage lang. Dafür in Vercel unter **Storage** eine **Postgres**-Datenbank (oder KV) anlegen, damit `POSTGRES_URL` gesetzt ist. Lokal werden Spenden in `data/donations.json` gespeichert.

SumUp ruft nach Statusänderungen `POST /api/webhooks/sumup` auf (`return_url`). Zusätzlich speichert die Danke-Seite die Spende, sobald der Checkout bestätigt ist.

## Deploy auf Vercel

`https://spendenwidget.vercel.app` ist der Projektname. Ohne erfolgreichen Build antwortet Vercel mit **DEPLOYMENT_NOT_FOUND** – die Domain existiert, aber es gibt kein Deployment.

### Wenn der Import fehlgeschlagen ist

1. In Vercel das Projekt **spendenwidget** öffnen.
2. **Settings → Git**: Repository verbinden.
3. **Production Branch** auf `main` stellen (dort liegt jetzt die Next.js-App).
4. Framework Preset: **Next.js**.
5. **Deployments → Create Deployment** von `main`, oder Git neu verbinden und erneut deployen.

### Origin (Cursor) oder GitHub

Dieses Repo liegt auf **Cursor Origin** und ist privat.

- **Vercel Pro / Enterprise:** *New Project → Continue with Origin* → `hubert-schagerl/spendenwidget` importieren.
- **Vercel Hobby:** Origin-Repos können nicht deployt werden. Dann ein GitHub-Repository anlegen, denselben Stand von `main` dorthin pushen und **von GitHub** importieren – nicht von Origin.

Hobby-Deployments akzeptieren außerdem nur Commits des Kontoinhabers. Agent-Commits können auf Hobby blockiert sein; in dem Fall Vercel Pro nutzen oder den Stand selbst committen.
