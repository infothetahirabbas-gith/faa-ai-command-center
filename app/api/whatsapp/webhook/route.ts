import { envelope, json } from "@/lib/server/envelope";
export const dynamic = "force-dynamic";

// WhatsApp webhook. Honest not_configured until Meta credentials exist in
// server environment variables. Tokens are never logged or echoed.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (mode === "subscribe" && expected && token === expected && challenge) {
    return new Response(challenge, { status: 200, headers: { "content-type": "text/plain" } });
  }
  return json(envelope({
    resource: "whatsapp-webhook",
    data: { configured: false, status: "not_configured" },
    message: "WhatsApp webhook is not configured yet. Add WHATSAPP_VERIFY_TOKEN, WHATSAPP_ACCESS_TOKEN, WHATSAPP_PHONE_NUMBER_ID and WHATSAPP_BUSINESS_ACCOUNT_ID in server environment variables, then register this URL in Meta. No messages are received or sent until then.",
    missingSources: ["WhatsApp Business Platform credentials"],
  }));
}
export async function POST() {
  if (!process.env.WHATSAPP_APP_SECRET) {
    return json(envelope({
      resource: "whatsapp-webhook",
      data: { configured: false, status: "not_configured" },
      message: "WhatsApp webhook events are not accepted yet because WHATSAPP_APP_SECRET is not configured for signature verification. Nothing was processed.",
      missingSources: ["WhatsApp Business Platform credentials"],
    }), 503);
  }
  return json(envelope({
    resource: "whatsapp-webhook", status: "unavailable",
    data: { configured: true, processed: false },
    message: "Signature verification and database persistence activate with the full WhatsApp integration phase.",
    missingSources: ["PostgreSQL database (DATABASE_URL)"],
  }), 503);
}
