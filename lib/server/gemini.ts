// Server-only Google AI Studio (Gemini) integration. The key is read from
// server environment variables only, never sent to the client, never
// logged, never exported. GEMINI_API_KEY or GOOGLE_AI_STUDIO_API_KEY.
export const GEMINI_MODELS = ["gemini-2.5-flash", "gemini-2.5-pro", "gemini-2.0-flash"];
export const DEFAULT_GEMINI_MODEL = "gemini-2.5-flash";
export function geminiKey(env: Record<string, string | undefined> = process.env): string | null {
  const key = env.GEMINI_API_KEY?.trim() || env.GOOGLE_AI_STUDIO_API_KEY?.trim();
  return key ? key : null;
}
export function geminiStatus(env: Record<string, string | undefined> = process.env) {
  return { connected: Boolean(geminiKey(env)), provider: "Google AI Studio (Gemini)", models: GEMINI_MODELS, defaultModel: DEFAULT_GEMINI_MODEL,
    envNames: ["GEMINI_API_KEY", "GOOGLE_AI_STUDIO_API_KEY"] };
}
export function safeModel(model: unknown): string {
  return typeof model === "string" && GEMINI_MODELS.includes(model) ? model : DEFAULT_GEMINI_MODEL;
}
type FetchLike = typeof fetch;
export async function analyzeWithGemini(input: { question: string; summary: unknown; model?: string },
  opts: { env?: Record<string, string | undefined>; fetchImpl?: FetchLike; timeoutMs?: number } = {}):
  Promise<{ ok: boolean; connected: boolean; answer: string; model: string }> {
  const model = safeModel(input.model);
  const key = geminiKey(opts.env);
  if (!key) return { ok: false, connected: false, model,
    answer: "Gemini AI Not connected: server par GEMINI_API_KEY ya GOOGLE_AI_STUDIO_API_KEY set nahi hai. Local analysis available hai, koi figure invent nahi ki gayi." };
  const prompt = [
    "You are the FAA AI Command Center analyst for Fly Aviation Travel.",
    "Default language Roman Urdu hai. Sirf tab English mein jawab dein jab user ne English mein likha ho ya English select ki ho. Urdu script sirf tab jab user Urdu script mein likhe.",
    "Accuracy lazmi hai: numbers, naam, dates kabhi invent na karein. Data missing ho to Roman Urdu mein saaf batayein kya missing hai aur data kaise add ya connect hoga.",
    "Use ONLY the governed summary JSON below. Never invent numbers, prices, availability or confirmations.",
    "Structure the answer with these headings: Verified data, Calculated metrics, AI interpretation, Prediction (labelled estimate with assumptions), Recommendation.",
    "State records analyzed and missing sources. If data is insufficient, say so plainly.",
    `Question: ${input.question}`,
    `Governed summary: ${JSON.stringify(input.summary).slice(0, 12000)}`,
  ].join("\n");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 20000);
  try {
    const res = await (opts.fetchImpl ?? fetch)(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      { method: "POST", signal: controller.signal,
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) });
    if (!res.ok) return { ok: false, connected: true, model,
      answer: `Gemini API error (HTTP ${res.status}). Local analysis use karein, koi figure invent nahi ki gayi.` };
    const body = await res.json() as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    const text = body.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
    if (!text) return { ok: false, connected: true, model, answer: "Gemini ne khaali jawab diya. Local analysis use karein." };
    return { ok: true, connected: true, model, answer: text };
  } catch {
    return { ok: false, connected: true, model,
      answer: "Gemini request timeout ya network error. Local analysis use karein, koi figure invent nahi ki gayi." };
  } finally { clearTimeout(timer); }
}
