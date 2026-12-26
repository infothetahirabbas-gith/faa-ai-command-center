export const dynamic = "force-dynamic";
// Server-Sent Events heartbeat. Honest scope: this proves the live channel,
// it does not claim company-wide real-time data until DATABASE_URL and
// REDIS_URL connect the event engine to shared company records.
export function GET() {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      const send = (event: string, data: unknown) =>
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      send("connected", { at: new Date().toISOString(), scope: "channel only, company event source not connected",
        database: process.env.DATABASE_URL ? "configured" : "not_connected",
        redis: process.env.REDIS_URL ? "configured" : "not_connected" });
      const timer = setInterval(() => send("heartbeat", { at: new Date().toISOString() }), 15000);
      setTimeout(() => { clearInterval(timer); try { controller.close(); } catch { /* closed */ } }, 60000);
    },
  });
  return new Response(stream, { headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" } });
}
