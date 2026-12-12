export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { getSessionUser } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { data: item, error } = await supabase.from("items").select("*").eq("id", id).single();
    if (error || !item) return NextResponse.json({ error: "Item not found" }, { status: 404 });
    return NextResponse.json(item);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to fetch item";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

// UPDATE: PATCH an existing item
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const updateData = await req.json();
    const { userId, user_id: _bodyUserId, ...fields } = updateData;
    void _bodyUserId;

    const sessionUser = getSessionUser(req);
    const actorId = sessionUser?.id || userId || _bodyUserId;

    if (!actorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    if (fields.status !== undefined && fields.status !== "open" && fields.status !== "resolved") {
      return NextResponse.json({ error: "Invalid status value" }, { status: 400 });
    }

    // 1. Ownership check
    const { data: item } = await supabase.from("items").select("user_id").eq("id", id).single();
    if (!item || (item.user_id !== actorId && !sessionUser?.isAdmin)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 });
    }

    // 2. Perform the update
    const { data, error } = await supabase
      .from("items")
      .update({ ...fields, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to update item";
    console.error("[api/items/[id]] PATCH Error:", error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const sessionUser = getSessionUser(req);
    const actorId = sessionUser?.id || searchParams.get("userId");

    if (!actorId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: item } = await supabase
      .from("items")
      .select("user_id, image_urls")
      .eq("id", id)
      .single();
    if (!item || (item.user_id !== actorId && !sessionUser?.isAdmin)) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 });
    }

    if (item.image_urls?.length > 0) {
      const paths = item.image_urls
        .map((url: string) => {
          const parts = url.split("/item_images/");
          return parts.length > 1 ? decodeURIComponent(parts[1]) : null;
        })
        .filter(Boolean);
      if (paths.length > 0) await supabase.storage.from("item_images").remove(paths);
    }

    const { error } = await supabase.from("items").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to delete item";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
