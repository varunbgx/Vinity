export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { supabase } from "@/lib/supabase";

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = (await req.json()) as {
      senderName?: string;
      senderEmail?: string;
      senderPhone?: string;
      proofDetails?: string;
      message?: string;
    };

    const senderName = (body.senderName || "").trim().slice(0, 120);
    const senderEmail = (body.senderEmail || "").trim().toLowerCase().slice(0, 200);
    const senderPhone = (body.senderPhone || "").trim().slice(0, 40);
    const proofDetails = (body.proofDetails || "").trim().slice(0, 1500);
    const message = (body.message || "").trim().slice(0, 2000);

    if (!senderName || !senderEmail || !senderEmail.includes("@") || !message) {
      return NextResponse.json(
        { error: "Please provide your name, a valid email, and a message." },
        { status: 400 }
      );
    }

    // 1. Fetch item from Supabase to get the verified recipient email
    const { data: item, error: dbError } = await supabase
      .from("items")
      .select("id, title, type, category, location_text, contact_email")
      .eq("id", id)
      .single();

    if (dbError || !item) {
      return NextResponse.json({ error: "Item not found." }, { status: 404 });
    }

    if (!item.contact_email) {
      return NextResponse.json(
        { error: "No contact email is registered for this item." },
        { status: 400 }
      );
    }

    // 2. Send email via Gmail SMTP
    const gmailUser = process.env.GMAIL_USER;
    const gmailPass = process.env.GMAIL_APP_PASSWORD;

    if (!gmailUser || !gmailPass) {
      return NextResponse.json(
        { error: "Email delivery service is not configured." },
        { status: 500 }
      );
    }

    const transporter = nodemailer.createTransport({
      host: "smtp.gmail.com",
      port: 465,
      secure: true,
      auth: { user: gmailUser, pass: gmailPass },
    });

    const itemTypeLabel = item.type === "found" ? "FOUND" : "LOST";

    await transporter.sendMail({
      from: `"Vinity Registry" <${gmailUser}>`,
      to: item.contact_email,
      replyTo: senderEmail,
      subject: `Vinity Verification Request — ${item.title}`,
      html: `
        <div style="background:#050505;color:#f8f8f8;font-family:monospace;padding:36px;max-width:560px;margin:0 auto;border:1px solid #222;">
          <h2 style="letter-spacing:-1px;margin:0 0 6px;color:#fff;">VINITY</h2>
          <p style="color:#3b82f6;font-size:11px;margin:0 0 28px;text-transform:uppercase;letter-spacing:2px;">
            Verification &amp; Contact Request (${itemTypeLabel})
          </p>

          <div style="border:1px solid #222;background:#0c0c0c;padding:16px;margin-bottom:24px;">
            <p style="margin:0 0 6px;color:#888;font-size:11px;text-transform:uppercase;">Asset</p>
            <p style="margin:0 0 4px;color:#fff;font-size:16px;font-weight:bold;">${escapeHtml(item.title)}</p>
            <p style="margin:0;color:#888;font-size:12px;">${escapeHtml(item.category || "")} · ${escapeHtml(item.location_text || "")}</p>
          </div>

          <p style="margin:0 0 6px;color:#888;font-size:11px;text-transform:uppercase;">From</p>
          <p style="margin:0 0 4px;color:#fff;font-size:13px;">${escapeHtml(senderName)}</p>
          <p style="margin:0 0 4px;color:#aaa;font-size:13px;">Email: ${escapeHtml(senderEmail)}</p>
          ${senderPhone ? `<p style="margin:0 0 18px;color:#aaa;font-size:13px;">Phone: ${escapeHtml(senderPhone)}</p>` : `<div style="margin-bottom:18px;"></div>`}

          ${
            proofDetails
              ? `<p style="margin:0 0 6px;color:#888;font-size:11px;text-transform:uppercase;">Verification / Proof Details</p>
                 <p style="margin:0 0 18px;color:#ddd;font-size:13px;white-space:pre-wrap;border-left:2px solid #3b82f6;padding-left:12px;">${escapeHtml(proofDetails)}</p>`
              : ""
          }

          <p style="margin:0 0 6px;color:#888;font-size:11px;text-transform:uppercase;">Message</p>
          <p style="margin:0 0 24px;color:#ddd;font-size:13px;white-space:pre-wrap;">${escapeHtml(message)}</p>

          <p style="color:#666;font-size:11px;border-top:1px solid #222;padding-top:16px;margin:0;">
            Reply directly to this email to respond to ${escapeHtml(senderEmail)}.
          </p>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Failed to send verification request.";
    console.error("[api/items/[id]/inquire] POST Error:", error);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
