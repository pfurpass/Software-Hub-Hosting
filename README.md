# NovaHost

Ein Kunden-Serverbestell-Panel: Kunden registrieren sich, wählen einen Plan, bezahlen sicher über **Mollie**
und erhalten automatisch einen eigenen virtuellen Server auf einer **Proxmox VE**-Infrastruktur. Die Anmeldung
läuft über **Firebase Authentication** (E-Mail/Passwort + Google).

Im Gegensatz zu vollständigen Hosting-Panels (z. B. PPanel) gibt es hier bewusst **kein Admin-/Reseller-Backend** —
nur den Kundenbereich zum Bestellen und Verwalten der eigenen Server. Pläne/Templates werden direkt in der
Datenbank gepflegt (siehe `prisma/seed.ts`).

## Tech-Stack

- **Next.js 16** (App Router, TypeScript, Tailwind CSS v4)
- **Firebase Authentication** — Login/Registrierung (Client SDK + Admin SDK für Session-Cookies)
- **Prisma + SQLite** (per `DATABASE_URL` einfach auf Postgres/MySQL umstellbar) — Nutzer, Pläne, Bestellungen, Server
- **Mollie API** — Zahlungsabwicklung (Kreditkarte, iDEAL, PayPal, …)
- **Proxmox VE API** — automatisches Klonen, Starten, Stoppen und Neustarten von VMs

## Ablauf

1. Kunde registriert sich (Firebase Auth) → Konto wird beim ersten Login automatisch in der lokalen DB angelegt.
2. Kunde wählt einen Plan, vergibt einen Hostnamen → Bestellung (`Order`) wird angelegt und eine Mollie-Zahlung erstellt.
3. Kunde bezahlt im Mollie-Checkout.
4. Mollie ruft den Webhook `POST /api/webhooks/mollie` auf (mit Fallback: die Rückkehr-Seite pollt zusätzlich
   `GET /api/orders/[id]`, falls der Webhook lokal nicht erreichbar ist).
5. Bei erfolgreicher Zahlung wird automatisch die Proxmox-API angesprochen: Template-VM klonen, Ressourcen
   (CPU/RAM) setzen, Root-Passwort per Cloud-Init konfigurieren, VM starten.
6. Der Kunde sieht im Dashboard IP-Adresse, Root-Passwort und kann den Server starten/stoppen/neustarten.

## Einrichtung

### 1. Abhängigkeiten installieren

```bash
npm install
```

### 2. Umgebungsvariablen

```bash
cp .env.example .env
```

Dann `.env` ausfüllen:

- **Firebase (Client)**: Firebase Console → Projekteinstellungen → Allgemein → Web-App → Konfiguration.
  Aktiviere unter *Authentication → Sign-in method* die Anbieter **E-Mail/Passwort** und **Google**.
- **Firebase Admin**: Firebase Console → Projekteinstellungen → Dienstkonten → *Neuen privaten Schlüssel generieren*.
  Die Werte `project_id`, `client_email` und `private_key` aus der JSON-Datei übernehmen (Zeilenumbrüche im
  Private Key als `\n` belassen).
- **Mollie**: [Mollie Dashboard → Entwickler → API-Schlüssel](https://my.mollie.com/dashboard/developers/api-keys).
  Für lokale Tests den `test_...`-Schlüssel verwenden.
- **Proxmox VE**: Ein API-Token anlegen (Datacenter → Permissions → API Tokens), z. B. `root@pam!novahost`, und
  dem zugehörigen Benutzer die Rechte `VM.Clone`, `VM.Config.*`, `VM.PowerMgmt`, `Datastore.AllocateSpace` geben.

### 3. Datenbank

```bash
npm run db:push   # legt das Schema in SQLite an (dev.db)
npm run db:seed   # legt Beispiel-Pläne an (Starter/Pro/Business)
```

`prisma/seed.ts` enthält Platzhalter-Werte für `proxmoxNodeId` (`"pve"`) und `templateVmId` (`9001`–`9003`).
**Diese müssen auf echte, vorbereitete Proxmox-Template-VMs zeigen** (Cloud-Init-fähig, z. B. Ubuntu/Debian
Cloud-Images), deren CPU/RAM/Disk zum jeweiligen Plan passen.

### 4. Entwicklung starten

```bash
npm run dev
```

App läuft unter [http://localhost:3000](http://localhost:3000).

> **Hinweis zu Mollie-Webhooks lokal:** Mollie kann `localhost` nicht erreichen. Nutze z. B. `ngrok` und trage die
> öffentliche URL als `NEXT_PUBLIC_APP_URL` ein, oder verlasse dich auf den Polling-Fallback auf der
> Bestell-Rückkehrseite (`/dashboard/order/[id]/return`), der den Zahlungsstatus aktiv bei Mollie abfragt.

### 5. Production Build

```bash
npm run build
npm run start
```

## Proxmox-Vorbereitung

1. Erstelle für jeden Plan eine Cloud-Init-fähige Template-VM (Rechtsklick → *Convert to Template*).
2. Trage `proxmoxNodeId` (Node-Name) und `templateVmId` (VMID der Vorlage) in `prisma/seed.ts` bzw. direkt in der
   `Plan`-Tabelle ein.
3. Stelle sicher, dass das Template den QEMU-Guest-Agent installiert hat, damit die IP-Adresse nach dem Start
   automatisch ausgelesen werden kann (`src/lib/proxmox.ts` → `getVmIpAddress`).

## Projektstruktur

```
src/
  app/                 Next.js App Router Seiten & API-Routen
  components/          UI-Komponenten (Landing Page, Dashboard, Formulare)
  components/ui/       Wiederverwendbare Design-Bausteine (Button, Card, Input, Badge)
  lib/
    firebase/          Firebase Client- & Admin-SDK-Setup
    mollie.ts          Mollie-Client
    proxmox.ts          Proxmox-API-Client (klonen, starten, stoppen, IP auslesen, …)
    provisioning.ts     Orchestriert die Server-Erstellung nach erfolgreicher Zahlung
    session.ts          Server-seitige Session-/Nutzerauflösung
prisma/
  schema.prisma        Datenmodell (User, Plan, Order, Server)
  seed.ts              Beispiel-Pläne
```

## Sicherheit

- Sessions laufen über httpOnly-Cookies (Firebase Session Cookies), nicht über clientseitig lesbare Tokens.
- Alle server-/besitzerbezogenen API-Routen prüfen, dass der angefragte Server/die Bestellung dem eingeloggten
  Nutzer gehört, bevor eine Aktion ausgeführt wird.
- Proxmox- und Mollie-API-Aufrufe laufen ausschließlich serverseitig; Secrets werden nie an den Client gesendet.
