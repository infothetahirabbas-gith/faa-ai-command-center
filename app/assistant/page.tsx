"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { parseIntent, answerFor, QUICK_COMMANDS, type Intent } from "@/lib/intent";
import { Freshness } from "@/components/ui";
import { RECORDS_KEY, assistantLocalAnswer, loadJson, migrateDrafts, type LocalRecord } from "@/lib/local";

type Turn = { role: "ceo" | "assistant"; text: string; intent?: Intent };
type VoiceState = "idle" | "listening" | "thinking" | "speaking" | "unsupported";

export default function AssistantPage() {
  const [turns, setTurns] = useState<Turn[]>([
    { role: "assistant", text: "Assalam o alaikum. Main FAA AI Personal Assistant hoon. English ya Roman Urdu mein poochain, voice ya text se. Main sirf connected data se jawab dunga, number kabhi invent nahi karunga." },
  ]);
  const [input, setInput] = useState("");
  const [voice, setVoice] = useState<VoiceState>("idle");
  const [transcript, setTranscript] = useState("");
  const [supported, setSupported] = useState<boolean | null>(null);
  const recognitionRef = useRef<unknown>(null);
  const lastIntentRef = useRef<Intent | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.onstart = () => setVoice("speaking");
    utter.onend = () => setVoice("idle");
    window.speechSynthesis.speak(utter);
  }
  function stopSpeaking() {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setVoice("idle");
  }

  async function ask(raw: string) {
    const text = raw.trim();
    if (!text) return;
    setVoice("thinking");
    const intent = parseIntent(text, lastIntentRef.current);
    lastIntentRef.current = intent;
    let answer = answerFor(intent);
    const localRecords = migrateDrafts(loadJson<LocalRecord[]>(RECORDS_KEY, []));
    const slug = intent.moduleHref.replace(/\//g, "") || null;
    const localAnswer = assistantLocalAnswer(slug, intent.module, localRecords);
    if (localAnswer) answer = localAnswer;
    try {
      const res = await fetch("/api/assistant/", { method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ command: text }) });
      const body = await res.json();
      if (body?.data?.answer && !localAnswer) answer = body.data.answer;
    } catch { /* local governed answer above remains valid */ }
    setTurns((t) => [...t, { role: "ceo", text }, { role: "assistant", text: answer, intent }]);
    setInput("");
    setTranscript("");
    speak(answer);
    if (!("speechSynthesis" in window)) setVoice("idle");
  }

  function toggleMic() {
    if (voice === "listening") {
      (recognitionRef.current as { stop?: () => void } | null)?.stop?.();
      setVoice("idle");
      return;
    }
    const w = window as unknown as Record<string, unknown>;
    const Ctor = (w.SpeechRecognition || w.webkitSpeechRecognition) as (new () => Record<string, unknown>) | undefined;
    if (!Ctor) {
      setVoice("unsupported");
      return;
    }
    const rec = new Ctor() as {
      lang: string; interimResults: boolean; continuous: boolean;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
      onend: (() => void) | null; onerror: (() => void) | null; start: () => void; stop: () => void;
    };
    rec.lang = "en-PK";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e) => {
      let text = "";
      let final = false;
      for (let i = 0; i < e.results.length; i++) {
        text += e.results[i][0].transcript;
        if (e.results[i].isFinal) final = true;
      }
      setTranscript(text);
      if (final) ask(text);
    };
    rec.onend = () => setVoice((v) => (v === "listening" ? "idle" : v));
    rec.onerror = () => setVoice("unsupported");
    recognitionRef.current = rec;
    setVoice("listening");
    rec.start();
  }

  const stateLabel: Record<VoiceState, string> = {
    idle: "Ready. Tap the microphone or type a command.",
    listening: "Listening. Bolain, main sun raha hoon.",
    thinking: "Thinking. Checking connected sources.",
    speaking: "Speaking. Tap Stop to interrupt.",
    unsupported: "Voice recognition is not supported in this browser. Text commands work fully. Try Chrome for voice.",
  };

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#981b2b]">AI Personal Assistant</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Ask, do not navigate</h1>
        <p className="muted mt-3 max-w-3xl">
          English and Roman Urdu, voice or text, with follow-up context. Answers come only from connected records
          through governed tools with role and branch scoping and a full audit log. With nothing connected, the
          assistant says so and names the missing integration.
        </p>
        <div className="mt-4"><Freshness text="Not connected. No source synced yet." /></div>
      </section>

      <section className="surface rounded-3xl p-6 text-center">
        <div className="flex h-16 items-end justify-center gap-1.5" aria-hidden="true">
          {[0.5, 0.9, 0.65, 1, 0.7, 0.95, 0.55, 0.85, 0.6].map((h, i) => (
            <span key={i} className={voice === "listening" || voice === "speaking" ? "wave-bar w-2 rounded-full bg-[#981b2b]" : "w-2 rounded-full bg-[#c9a227]"}
              style={{ height: `${h * 56}px`, animationDelay: `${i * 0.09}s` }} />
          ))}
        </div>
        <button onClick={toggleMic} aria-label={voice === "listening" ? "Stop listening" : "Start voice command"}
          className={`${voice === "listening" ? "listening" : ""} mt-4 h-24 w-24 rounded-full bg-[#981b2b] text-sm font-extrabold text-white shadow-xl`}>
          {voice === "listening" ? "STOP" : "MIC"}
        </button>
        <p className="mt-4 font-bold" aria-live="polite">{stateLabel[voice]}</p>
        {supported === false && voice !== "unsupported" ? (
          <p className="muted mt-1 text-sm">Note: this browser does not support speech recognition. Text commands below work fully.</p>
        ) : null}
        {transcript ? <p className="surface mx-auto mt-4 max-w-2xl rounded-2xl p-4 text-left"><span className="muted text-xs font-bold uppercase">Live transcription</span><br />{transcript}</p> : null}
        {voice === "speaking" ? (
          <button onClick={stopSpeaking} className="surface mt-4 rounded-full px-5 py-2 text-sm font-bold">Stop speaking</button>
        ) : null}
        <div className="mx-auto mt-6 flex max-w-2xl gap-2">
          <label className="sr-only" htmlFor="cmd">Type a command</label>
          <input id="cmd" value={input} onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") ask(input); }}
            placeholder="Aaj ki overall report do, ya: marketing performance dikhao"
            className="surface min-w-0 flex-1 rounded-full px-5 py-3" />
          <button onClick={() => ask(input)} className="rounded-full bg-[#171a21] px-6 py-3 font-bold text-white">Ask</button>
        </div>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {QUICK_COMMANDS.map((q) => (
            <button key={q} onClick={() => ask(q)} className="surface rounded-full px-4 py-2 text-sm font-semibold">{q}</button>
          ))}
        </div>
      </section>

      <section aria-label="Conversation" className="space-y-3">
        <h2 className="text-xl font-extrabold">Conversation</h2>
        {turns.map((t, i) => (
          <article key={i} className={`surface fade-up max-w-3xl rounded-2xl p-5 ${t.role === "ceo" ? "ml-auto border-[#981b2b]" : ""}`}>
            <p className="muted text-xs font-extrabold uppercase tracking-wide">{t.role === "ceo" ? "CEO" : "FAA AI Assistant"}</p>
            <p className="mt-2">{t.text}</p>
            {t.intent ? (
              <div className="mt-4 rounded-xl border border-dashed p-4 text-sm">
                <p><strong>Report:</strong> {t.intent.report}</p>
                <p><strong>Period:</strong> {t.intent.period}</p>
                <p><strong>Source:</strong> Not connected ({t.intent.missingIntegration})</p>
                <p><strong>Freshness:</strong> No sync has run</p>
                <p><strong>Records analyzed:</strong> None, source not connected</p>
                <p><strong>Missing sources:</strong> {t.intent.missingIntegration}</p>
                {t.intent.action ? (
                  <p className="mt-2"><strong>Action proposal:</strong> {t.intent.action}. Approval level: {t.intent.approvalLevel}. Executable: no, database and source systems are not connected. Nothing was changed and no success is claimed.</p>
                ) : null}
                <p className="mt-3 flex flex-wrap gap-2">
                  <Link href={t.intent.moduleHref} className="rounded-full bg-[#981b2b] px-4 py-2 font-bold text-white">Open {t.intent.module}</Link>
                  <Link href="/settings/" className="surface rounded-full px-4 py-2 font-bold">Connect in Settings</Link>
                </p>
              </div>
            ) : null}
          </article>
        ))}
        <p className="muted text-sm">Follow-ups keep context: after a report, ask &quot;aur branch wise?&quot; and the assistant keeps the same report and period. Action approvals: low risk may automate later, medium needs confirmation, high needs explicit CEO approval. Every action will be audit logged.</p>
      </section>
    </div>
  );
}
