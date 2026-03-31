export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

// POST: Create a new item report
export async function POST(req: NextRequest) {
  try {
    const itemData = await req.json();

    const { data, error } = await supabase
      .from('items')
      .insert([itemData])
      .select()
      .single();

    if (error) {
      console.error("===== SUPABASE ERROR =====");
      console.error(error);
      console.error("==========================");
      throw error;
    }

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("[api/items] POST Error:", error);
    return NextResponse.json({ error: error.message || "Failed to create item" }, { status: 500 });
  }
}

// GET: List recent items with search and filter
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const type = searchParams.get('type'); // 'lost' or 'found'
    const queryTerm = searchParams.get('q'); // Search query
    const limit = parseInt(searchParams.get('limit') || '50');

    let query = supabase
      .from('items')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (type) {
      query = query.eq('type', type);
    }

    if (queryTerm) {
      // Search in title, description, and location_text
      query = query.or(`title.ilike.%${queryTerm}%,description.ilike.%${queryTerm}%,location_text.ilike.%${queryTerm}%`);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json(data);
  } catch (error: any) {
    console.error("[api/items] GET Error:", error);
    return NextResponse.json({ error: error.message || "Failed to fetch items" }, { status: 500 });
  }
}
