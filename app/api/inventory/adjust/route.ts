import { NextResponse } from "next/server";
import { hasSession } from "@/lib/auth";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

const allowedDeltas = new Set([-10, -1, 1, 10]);

export async function POST(request: Request) {
  if (!(await hasSession()))
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await request.json().catch(() => ({}));
  const itemKey = typeof body.itemKey === "string" ? body.itemKey : "";
  const delta = Number(body.delta);
  if (!itemKey || !allowedDeltas.has(delta)) {
    return NextResponse.json(
      { error: "Invalid inventory adjustment." },
      { status: 400 },
    );
  }

  const { data, error } = await getSupabaseAdmin().rpc("adjust_inventory", {
    p_item_key: itemKey,
    p_delta: delta,
  });

  if (error)
    return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data?.length)
    return NextResponse.json(
      { error: "Inventory item not found." },
      { status: 404 },
    );
  return NextResponse.json({ item: data[0] });
}
