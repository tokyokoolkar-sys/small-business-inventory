import { NextResponse } from "next/server";
import { hasSession } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await hasSession()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await getSupabaseAdmin()
    .from("inventory_items")
    .select("item_key,name,category,variant,stock,sort_order,updated_at")
    .order("sort_order", { ascending: true });

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(
    { items: data },
    { headers: { "Cache-Control": "no-store" } },
  );
}
