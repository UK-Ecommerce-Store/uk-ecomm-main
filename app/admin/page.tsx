import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/admin-dashboard";
import { requirePageUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const user = await requirePageUser(["ADMIN"]);
  if (!user) redirect("/login?next=/admin");
  return <AdminDashboard user={user} />;
}