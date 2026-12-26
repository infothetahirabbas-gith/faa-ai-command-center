"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { parseIntent, answerFor, QUICK_COMMANDS, type Intent } from "@/lib/intent";
import { Freshness } from "@/components/ui";
import {
  RECORDS_KEY, activeRecords, assistantLocalAnswer, buildAnalysisSummary, computeSalesTotals,
  createEmployeeRecord, globalSearch, loadJson, migrateDrafts, removeRecords, saveJson, type LocalRecord,
} from "@/lib/local";
import { DEFAULT_ASSISTANT_LANGUAGE, detectAssistantLanguage, parseVoiceCommand, type AssistantLanguage } from "@/lib/voice";
import { ACCESS_KEY, whoHasAccess, type AccessGrant } from "@/lib/access";
import { MEMORY_KEY, SEED_FACTS, knowledgeAnswer, mergeFacts, type MemoryFact } from "@/lib/knowledge";
import { inboxItems, unreadSummary } from "@/lib/inbox";

type Turn = { role: "ceo" | "assistant"; text: string; intent?: Intent };
type VoiceState = "idle" | "listening" | "thinking" | "speaking" | "unsupported";

export default function AssistantPage() {
  const [turns, setTurns] = useState<Turn[]>([
    { role: "assistant", text: "Assalam o alaikum Tahir bhai. Main FAA AI Personal Assistant hoon, hamesha Roman Urdu mein baat karunga jab tak aap English na select karein. Voice ya text se poochain. Main sirf entered ya connected data se perfect info dunga, number, naam ya date kabhi invent nahi karunga. Data missing hoga to saaf bataunga kya missing hai aur data kaise aayega." },
  ]);
  const [input, setInput] = useState("");
  const [voice, setVoice] = useState<VoiceState>("idle");
  const [transcript, setTranscript] = useState("");
  const [supported, setSupported] = useState<boolean | null>(null);
  const [lang, setLang] = useState("en-PK");
  const [assistantLang, setAssistantLang] = useState<AssistantLanguage>(DEFAULT_ASSISTANT_LANGUAGE);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [speed, setSpeed] = useState(1);
  const [geminiOn, setGeminiOn] = useState(true);
  const recognitionRef = useRef<unknown>(null);
  const lastIntentRef = useRef<Intent | null>(null);

  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    setSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    if ("speechSynthesis" in window) {
      const load = () => setVoices(window.speechSynthesis.getVoices());
      load(); window.speechSynthesis.onvoiceschanged = load;
    }
  }, []);

  function speak(text: string) {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang; utter.rate = speed;
    const chosen = voices.find((v) => v.name === voiceName);
    if (chosen) utter.voice = chosen;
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
    const localRecords0 = migrateDrafts(loadJson<LocalRecord[]>(RECORDS_KEY, []));
    const action = parseVoiceCommand(text);
    const detectedLang = detectAssistantLanguage(text, assistantLang);
    let actionAnswer: string | null = null;
    if (/(unread|whatsapp.*msg|messages aaye|email check|inbox)/i.test(text)) {
      const items = inboxItems(localRecords0).filter((i) => /email/i.test(text) ? i.channel === "Email" : /whatsapp/i.test(text) ? i.channel === "WhatsApp" : true);
      actionAnswer = `${unreadSummary(items)} Reply ke liye WhatsApp ya Communication module mein Reply approval screen se exact message approve karein, main auto-send kabhi nahi karunga.`;
    } else if (/(is ko reply|reply do|jawab do)/i.test(text)) {
      actionAnswer = "Reply draft ke liye WhatsApp ya Communication module kholain, message par Reply draft banayen dabayen, exact recipient aur exact message approve karein. Bina approval send kabhi nahi hoga.";
    }
    const companyAnswer = knowledgeAnswer(text, mergeFacts(SEED_FACTS, loadJson<MemoryFact[]>(MEMORY_KEY, [])));
    if (!actionAnswer && companyAnswer && /(fly aviation|company|branch|office|service|visa|umrah|flight|tour|contact|number|iata|drop-box|dropbox)/i.test(text) && !/(report|sales|employee|leads|kitni leads)/i.test(text)) {
      actionAnswer = companyAnswer;
    } else if (/(access|kis ko access|who has access)/i.test(text)) {
      actionAnswer = whoHasAccess(loadJson<AccessGrant[]>(ACCESS_KEY, []));
    } else if (action.kind === "open") {
      actionAnswer = `${action.module} module khol raha hoon.`;
      setTimeout(() => { window.location.href = action.href; }, 600);
    } else if (action.kind === "whatsapp_unanswered") {
      const n = activeRecords(localRecords0).filter((r) => r.module === "whatsapp" && r.status === "Unanswered").length;
      actionAnswer = `WhatsApp unanswered entered records: ${n}. Connected WhatsApp data abhi Not connected hai, Connect WhatsApp panel WhatsApp module mein hai.`;
    } else if (action.kind === "sales_today") {
      const today = new Date().toISOString().slice(0, 10);
      const t = computeSalesTotals(localRecords0.filter((r) => r.createdAt.startsWith(today)));
      actionAnswer = t.count ? `Aaj ki sales entered records se: count ${t.count}, total ${t.totalSales}, received ${t.received}, pending ${t.pending}, refund ${t.refunded}.` : "Aaj koi sales record entered nahi. Sales module mein add ya import karein, figure invent nahi ki gayi.";
    } else if (action.kind === "employee_report") {
      const mine = activeRecords(localRecords0).filter((r) => (r.employee || r.owner || r.title).toLowerCase().includes(action.name.toLowerCase()));
      actionAnswer = mine.length ? `${action.name} report: ${mine.length} entered records. Modules: ${[...new Set(mine.map((r) => r.module))].join(", ")}. Statuses: ${mine.map((r) => r.status).join(", ")}.` : `${action.name} ka koi entered record nahi mila. Employees mein Add Employee se add karein.`;
    } else if (action.kind === "search") {
      const found = globalSearch(localRecords0, action.query);
      actionAnswer = found.length ? `${found.length} records mile: ${found.slice(0, 5).map((r) => `${r.title} (${r.module}, ${r.status})`).join("; ")}.` : `"${action.query}" ka koi entered record nahi mila.`;
    } else if (action.kind === "add") {
      if (action.name && window.confirm(`Add ${action.name} as ${action.role} in ${action.module}? Confirmation ke baad save hoga.`)) {
        const now = new Date().toISOString();
        const record = action.module === "employees"
          ? createEmployeeRecord({ name: action.name, role: action.role }, String(Date.now()), now)
          : { id: String(Date.now()), module: action.module, title: action.name, detail: `Voice agent se add kiya gaya ${action.module} record.`, status: "New", owner: "", branch: "", value: null, createdAt: now, updatedAt: now, employeeRole: action.role };
        saveJson(RECORDS_KEY, [record, ...localRecords0]);
        actionAnswer = `${action.name} add ho gaya ${action.module} mein as ${action.role}. Local workspace data hai.`;
      } else actionAnswer = "Add cancel kar diya, kuch save nahi hua.";
    } else if (action.kind === "remove") {
      const target = activeRecords(localRecords0).find((r) => r.title.toLowerCase().includes(action.name.toLowerCase()));
      if (!target) actionAnswer = `${action.name} naam ka entered record nahi mila, kuch remove nahi hua.`;
      else if (window.confirm(`Remove "${target.title}" (${target.module})? Trash mein jayega, Restore available hai.`)) {
        const out = removeRecords(localRecords0, [target.id], new Date().toISOString());
        if (out.blocked.length) actionAnswer = `Warning: last Super Admin remove nahi ho sakta (${out.blocked.join(", ")}).`;
        else { saveJson(RECORDS_KEY, out.records); actionAnswer = `"${target.title}" remove ho gaya Trash mein. Module ke Trash se Restore kar sakte hain.`; }
      } else actionAnswer = "Remove cancel kar diya, kuch change nahi hua.";
    }
    const intent = parseIntent(text, lastIntentRef.current);
    lastIntentRef.current = intent;
    let answer = actionAnswer ?? answerFor(intent);
    const localRecords = migrateDrafts(loadJson<LocalRecord[]>(RECORDS_KEY, []));
    const slug = intent.moduleHref.replace(/\//g, "") || null;
    const localAnswer = assistantLocalAnswer(slug, intent.module, localRecords);
    if (localAnswer && !actionAnswer) answer = localAnswer;
    if (geminiOn && !actionAnswer && /(analy|kyun|why|report|summary|trend|performance|sales|employee)/i.test(text)) {
      try {
        const res = await fetch("/api/ai/analyze/", { method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ question: `[Language: ${detectedLang === "english" ? "English" : detectedLang === "urdu" ? "Urdu script" : "Roman Urdu"}] ${text}`, summary: buildAnalysisSummary(localRecords), model: "gemini-2.5-flash" }) });
        const body = await res.json();
        if (body.data?.ok && body.data.answer) answer = body.data.answer;
      } catch { /* honest local fallback stays */ }
    }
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
    rec.lang = lang;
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
    idle: "Tayyar hoon. Mic dabayein ya Roman Urdu mein likh kar poochain.",
    listening: "Listening. Bolain, main sun raha hoon.",
    thinking: "Soch raha hoon. Data check kar raha hoon, invent kuch nahi hoga.",
    speaking: "Bol raha hoon. Rokna ho to Stop dabayein.",
    unsupported: "Is browser mein voice recognition support nahi hai. Text mein Roman Urdu likh kar poochain, sab kaam karega. Voice ke liye Chrome try karein.",
  };

  return (
    <div className="space-y-6">
      <section>
        <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#981b2b]">AI Personal Assistant</p>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">Poochain, main Roman Urdu mein perfect info dunga</h1>
        <p className="muted mt-3 max-w-3xl">
          English and Roman Urdu, voice or text, with follow-up context. Voice Agent working hai: mic, waveform, live transcription, spoken reply with stop. Answers come only from connected or entered records
          through governed tools with role and branch scoping and a full audit log. With nothing connected, the
          assistant says so and names the missing integration.
        </p>
        <div className="mt-4"><Freshness text="Not connected. No source synced yet." /></div>
      </section>

      <section id="voice-agent" className="voice-sheet surface scroll-mt-24 rounded-3xl p-6 text-center">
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
        <p className="mt-4 font-bold" aria-live="polite">Voice Agent: {stateLabel[voice]}</p>
        <div className="mx-auto mt-4 flex max-w-2xl flex-wrap items-center justify-center gap-3 text-sm font-semibold">
          <label>Zubaan (default Roman Urdu)
            <select value={assistantLang} aria-label="Assistant language" className="surface ml-2 rounded-full px-3 py-2"
              onChange={(e) => { const v = e.target.value as AssistantLanguage; setAssistantLang(v); setLang(v === "urdu" ? "ur-PK" : v === "english" ? "en-US" : "en-PK"); }}>
              <option value="roman-urdu">Roman Urdu (default)</option><option value="urdu">Urdu script</option><option value="english">English</option>
            </select></label>
          <label>Voice
            <select value={voiceName} onChange={(e) => setVoiceName(e.target.value)} className="surface ml-2 rounded-full px-3 py-2" aria-label="Speech voice">
              <option value="">Default voice</option>
              {voices.map((v) => <option key={v.name} value={v.name}>{v.name} ({v.lang})</option>)}
            </select></label>
          <label>Speed {speed.toFixed(1)}x
            <input type="range" min="0.7" max="1.4" step="0.1" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="ml-2" aria-label="Speech speed" /></label>
          <label className="flex items-center gap-2"><input type="checkbox" checked={geminiOn} onChange={(e) => setGeminiOn(e.target.checked)} /> Gemini AI analysis (voice mode mein jawab bola bhi jayega)</label>
        </div>
        <p className="muted mx-auto mt-3 max-w-2xl text-sm">Voice commands: "Calling kholo", "Aaj ki sales do", "WhatsApp unanswered dikhao", "Ahmed ki report do", "Add employee Ahmed GM", "Search Ahmed", "Remove Ahmed" (confirmation ke baad), "Kis ko access hai?"</p>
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
