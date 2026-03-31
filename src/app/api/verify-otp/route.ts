export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function POST(req: NextRequest) {
  const { value: rawValue, otp } = await req.json();
  const value = rawValue?.toLowerCase();

  if (!value || !otp) {
    return NextResponse.json({ error: "Missing value or otp" }, { status: 400 });
  }

  // 1. Fetch OTP record from Supabase
  const { data: record, error: dbError } = await supabase
    .from('otps')
    .select('*')
    .eq('email', value)
    .single();

  if (dbError || !record) {
    return NextResponse.json({ error: "No OTP found. Please request a new one." }, { status: 400 });
  }

  // 2. Validate OTP
  if (record.otp !== otp) {
    return NextResponse.json({ error: "Incorrect OTP. Please try again." }, { status: 400 });
  }

  // 3. Validate Expiry
  const expiry = new Date(record.expiry).getTime();
  if (Date.now() > expiry) {
    // Delete expired record
    await supabase.from('otps').delete().eq('email', value);
    return NextResponse.json({ error: "OTP has expired. Please request a new one." }, { status: 400 });
  }

  // Valid — clear it so it can't be reused
  await supabase.from('otps').delete().eq('email', value);
  return NextResponse.json({ success: true });
}
