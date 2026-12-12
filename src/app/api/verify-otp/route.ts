export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { attachSessionCookie, buildUserFromEmail } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const { value: rawValue, otp: rawOtp } = await req.json();
  const value = typeof rawValue === "string" ? rawValue.trim().toLowerCase() : "";
  const otp = typeof rawOtp === "string" ? rawOtp.replace(/[\s-]+/g, "") : "";

  if (!value || !otp) {
    return NextResponse.json({ error: "Missing email or OTP." }, { status: 400 });
  }

  // 1. Fetch OTP record from Supabase
  const { data: record, error: dbError } = await supabase
    .from("otps")
    .select("*")
    .eq("email", value)
    .maybeSingle();

  if (dbError) {
    console.error("[verify-otp] DB Error:", dbError);
    return NextResponse.json({ error: `Database Error: ${dbError.message}` }, { status: 500 });
  }

  if (!record) {
    return NextResponse.json({ error: "No OTP found. Please request a new one." }, { status: 400 });
  }

  // 2. Validate OTP
  if (record.otp !== otp) {
    return NextResponse.json({ error: "Incorrect OTP. Please try again." }, { status: 400 });
  }

  // 3. Validate Expiry
  const expiry = new Date(record.expiry).getTime();
  if (Date.now() > expiry) {
    await supabase.from("otps").delete().eq("email", value);
    return NextResponse.json({ error: "OTP has expired. Please request a new one." }, { status: 400 });
  }

  // Valid — clear it so it can't be reused and issue persistent session cookie
  await supabase.from("otps").delete().eq("email", value);

  const user = buildUserFromEmail(value);
  const res = NextResponse.json({ success: true, user });
  attachSessionCookie(res, value);
  return res;
}
