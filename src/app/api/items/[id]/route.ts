export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { data: item, error } = await supabase.from('items').select('*').eq('id', id).single();
    if (error || !item) return NextResponse.json({ error: "Item not found" }, { status: 404 });
    return NextResponse.json(item);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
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
    const { userId, ...fields } = updateData;

    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    // 1. Ownership check
    const { data: item } = await supabase.from('items').select('user_id').eq('id', id).single();
    if (!item || item.user_id !== userId) {
      return NextResponse.json({ error: "Permission denied" }, { status: 403 });
    }

    // 2. Perform the update
    const { data, error } = await supabase
      .from('items')
      .update(fields)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (error: any) {
    console.error("[api/items/[id]] PATCH Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');

    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { data: item } = await supabase.from('items').select('user_id, image_urls').eq('id', id).single();
    if (!item || item.user_id !== userId) return NextResponse.json({ error: "Permission denied" }, { status: 403 });

    if (item.image_urls?.length > 0) {
      const paths = item.image_urls.map((url: string) => {
        const parts = url.split('/item_images/');
        return parts.length > 1 ? decodeURIComponent(parts[1]) : null;
      }).filter(Boolean);
      if (paths.length > 0) await supabase.storage.from('item_images').remove(paths);
    }

    const { error } = await supabase.from('items').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
