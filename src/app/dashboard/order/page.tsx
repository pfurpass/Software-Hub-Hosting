import { prisma } from "@/lib/prisma";
import { OrderForm } from "@/components/OrderForm";

export default async function OrderPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const { plan } = await searchParams;
  const plans = await prisma.plan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Server bestellen</h1>
        <p className="mt-1 text-sm text-muted">Wähle einen Plan, vergib einen Hostnamen und bezahle sicher mit Mollie.</p>
      </div>

      {plans.length === 0 ? (
        <p className="text-sm text-muted">
          Aktuell sind keine Pläne verfügbar. Bitte kontaktiere den Support oder versuche es später erneut.
        </p>
      ) : (
        <OrderForm plans={plans} initialSlug={plan} />
      )}
    </div>
  );
}
