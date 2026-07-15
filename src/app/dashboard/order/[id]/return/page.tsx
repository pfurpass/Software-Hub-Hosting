import { OrderReturnStatus } from "@/components/OrderReturnStatus";

export default async function OrderReturnPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto max-w-md">
      <OrderReturnStatus orderId={id} />
    </div>
  );
}
