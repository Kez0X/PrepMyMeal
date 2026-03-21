import { ShoppingListClient } from "@/components/shopping-list/ShoppingListClient";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function ShoppingListPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/signin");

  return <ShoppingListClient />;
}
