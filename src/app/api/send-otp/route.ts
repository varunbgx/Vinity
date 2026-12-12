export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { supabase } from "@/lib/supabase";

function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function POST(req: NextRequest) {
  const { value: rawValue } = await req.json();
  const value = typeof rawValue === "string" ? rawValue.trim().toLowerCase() : "";

  if (!value) {
    return NextResponse.json({ error: "Missing email address" }, { status: 400 });
  }

  const otp = generateOTP();
  const expiry = new Date(Date.now() + 10 * 60 * 1000).toISOString(); // 10 minutes

  try {
    // 1. Store OTP in Supabase (upsert)
    const { error: dbError } = await supabase
      .from('otps')
      .upsert({ 
        email: value, 
        otp: otp, 
        expiry: expiry 
      }, { onConflict: 'email' });

    if (dbError) {
      console.error("[send-otp] DB Error:", dbError);
      return NextResponse.json({ error: `Database Error: ${dbError.message}` }, { status: 500 });
    }

    // 2. ── Nodemailer / Gmail ──────────────────────────────────
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASSWORD;

    if (!gmailUser || !gmailPass) {
      return NextResponse.json({ error: "Gmail configuration missing on Vercel." }, { status: 500 });
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true, // use SSL
      auth: { user: gmailUser, pass: gmailPass },
    });

    try {
      await transporter.sendMail({
        from: `"Vinity Registry" <${gmailUser}>`,
        to: value,
        subject: `Vinity — Your OTP: ${otp}`,
        html: `
          <div style="background:#000;color:#fff;font-family:monospace;padding:40px;max-width:480px;margin:0 auto;border:1px solid #222;">
            <h2 style="letter-spacing:-1px;margin:0 0 8px">VINITY</h2>
            <p style="color:#666;font-size:11px;margin:0 0 32px;text-transform:uppercase;letter-spacing:2px">Authentication Protocol</p>
            <p style="color:#aaa;margin:0 0 16px;">Your one-time verification code is:</p>
            <h1 style="font-size:48px;letter-spacing:12px;margin:0 0 24px;color:#fff;">${otp}</h1>
            <p style="color:#555;font-size:12px;border-top:1px solid #222;padding-top:16px;">Valid for 10 minutes. Do not share this with anyone.</p>
          </div>
        `,
      });
    } catch (mailErr: unknown) {
      const msg = mailErr instanceof Error ? mailErr.message : "Unknown mail error";
      console.error("[send-otp] Mail Error:", mailErr);
      return NextResponse.json({ error: `Mail Delivery Failed: ${msg}` }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Unknown system failure";
    console.error("[send-otp] System Error:", err);
    return NextResponse.json({ error: `System Failure: ${msg}` }, { status: 500 });
  }
}
