import { Navbar } from "@/components/Navbar";
import { PlanCard } from "@/components/PlanCard";
import { LinkButton } from "@/components/ui/Button";
import { prisma } from "@/lib/prisma";
import { Rocket, ShieldCheck, Timer, CreditCard, Terminal, Gauge } from "lucide-react";

const FEATURE_LIST = [
  {
    icon: Rocket,
    title: "Live in unter 2 Minuten",
    description: "Nach der Zahlung wird dein Server automatisch auf unserer Proxmox-Infrastruktur provisioniert.",
  },
  {
    icon: CreditCard,
    title: "Sichere Zahlung mit Mollie",
    description: "iDEAL, Kreditkarte, PayPal & mehr — verschlüsselt abgewickelt über Mollie.",
  },
  {
    icon: ShieldCheck,
    title: "Isolierte KVM-VMs",
    description: "Jeder Server läuft in einer eigenen virtuellen Maschine mit vollem Root-Zugriff.",
  },
  {
    icon: Gauge,
    title: "Volle Kontrolle",
    description: "Starte, stoppe und starte deinen Server jederzeit neu — direkt aus dem Dashboard.",
  },
  {
    icon: Timer,
    title: "Monatlich kündbar",
    description: "Keine Mindestlaufzeit. Bestelle nur so viele Server, wie du wirklich brauchst.",
  },
  {
    icon: Terminal,
    title: "Root-Zugangsdaten sofort sichtbar",
    description: "IP-Adresse und Root-Passwort werden dir direkt nach der Bereitstellung angezeigt.",
  },
];

const FAQ = [
  {
    q: "Wie schnell ist mein Server einsatzbereit?",
    a: "Sobald deine Zahlung über Mollie bestätigt ist, wird dein Server automatisch über die Proxmox-API geklont und gestartet — in der Regel innerhalb von 1–2 Minuten.",
  },
  {
    q: "Welche Zahlungsmethoden werden unterstützt?",
    a: "Alle Methoden, die Mollie anbietet: Kreditkarte, iDEAL, PayPal, Bancontact, SOFORT-Überweisung und mehr.",
  },
  {
    q: "Kann ich meinen Server jederzeit kündigen?",
    a: "Ja, es gibt keine Mindestlaufzeit. Du bezahlst monatlich und kannst jederzeit im Dashboard kündigen.",
  },
  {
    q: "Wie melde ich mich an?",
    a: "Die Anmeldung erfolgt sicher über Firebase Authentication — per E-Mail/Passwort oder mit deinem Google-Konto.",
  },
];

export default async function Home() {
  const plans = await prisma.plan
    .findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } })
    .catch(() => []);

  return (
    <>
      <Navbar />
      <main className="flex-1">
        {/* Hero */}
        <section className="bg-grid relative overflow-hidden border-b border-border">
          <div className="absolute inset-0 bg-gradient-to-b from-brand/10 via-transparent to-transparent" />
          <div className="relative mx-auto max-w-5xl px-6 py-28 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-white/5 px-3 py-1 text-xs text-muted">
              <span className="size-1.5 rounded-full bg-success" /> Proxmox VE-Infrastruktur · Live-Verfügbarkeit
            </span>
            <h1 className="mt-6 text-5xl font-bold tracking-tight sm:text-6xl">
              Dein eigener Server, <span className="brand-gradient-text">in Minuten bestellt</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-lg text-muted">
              Wähle einen Plan, bezahle sicher mit Mollie und erhalte automatisch deinen eigenen virtuellen Server —
              ganz ohne technisches Vorwissen.
            </p>
            <div className="mt-10 flex items-center justify-center gap-4">
              <LinkButton href="#plans" size="lg">
                Plan auswählen
              </LinkButton>
              <LinkButton href="/register" variant="secondary" size="lg">
                Kostenlos registrieren
              </LinkButton>
            </div>
          </div>
        </section>

        {/* Plans */}
        <section id="plans" className="mx-auto max-w-6xl px-6 py-24">
          <div className="mx-auto max-w-xl text-center">
            <h2 className="text-3xl font-bold tracking-tight">Wähle deinen Server</h2>
            <p className="mt-3 text-muted">Transparente Preise. Keine versteckten Kosten. Monatlich kündbar.</p>
          </div>

          {plans.length > 0 ? (
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan, i) => (
                <PlanCard key={plan.id} plan={plan} highlighted={i === 1} />
              ))}
            </div>
          ) : (
            <p className="mt-14 text-center text-muted">
              Aktuell sind keine Pläne verfügbar. Bitte führe <code className="text-brand-2">npm run db:seed</code>{" "}
              aus, um Beispiel-Pläne anzulegen.
            </p>
          )}
        </section>

        {/* Features */}
        <section id="features" className="border-y border-border bg-elevated/30 py-24">
          <div className="mx-auto max-w-6xl px-6">
            <div className="mx-auto max-w-xl text-center">
              <h2 className="text-3xl font-bold tracking-tight">Alles, was du brauchst</h2>
              <p className="mt-3 text-muted">Von der Bestellung bis zum laufenden Server — vollständig automatisiert.</p>
            </div>
            <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURE_LIST.map(({ icon: Icon, title, description }) => (
                <div key={title} className="rounded-2xl border border-border bg-white/[0.02] p-6">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-brand/10 text-brand-2">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-2 text-sm text-muted">{description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-6 py-24">
          <h2 className="text-center text-3xl font-bold tracking-tight">Häufige Fragen</h2>
          <div className="mt-12 space-y-4">
            {FAQ.map(({ q, a }) => (
              <div key={q} className="rounded-2xl border border-border bg-white/[0.02] p-6">
                <h3 className="font-semibold">{q}</h3>
                <p className="mt-2 text-sm text-muted">{a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="border-t border-border">
          <div className="mx-auto max-w-4xl px-6 py-20 text-center">
            <h2 className="text-3xl font-bold tracking-tight">Bereit für deinen eigenen Server?</h2>
            <p className="mt-3 text-muted">Registriere dich kostenlos und bestelle in wenigen Klicks.</p>
            <div className="mt-8">
              <LinkButton href="/register" size="lg">
                Jetzt loslegen
              </LinkButton>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-10 text-center text-sm text-muted">
        © {new Date().getFullYear()} NovaHost. Alle Rechte vorbehalten.
      </footer>
    </>
  );
}
