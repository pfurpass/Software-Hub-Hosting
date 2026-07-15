import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session";
import { DashboardTopbar } from "@/components/DashboardTopbar";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");

  return (
    <div className="flex min-h-screen flex-1 flex-col">
      <DashboardTopbar email={user.email} name={user.name} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted">
        <Link href="/" className="hover:text-foreground">
          NovaHost
        </Link>{" "}
        · Kundenbereich
      </footer>
    </div>
  );
}
