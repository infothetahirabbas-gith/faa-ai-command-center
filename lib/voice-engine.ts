// Voice engine helpers: pure, tested logic behind the Assistant mic.
// Root causes fixed here:
// 1. Recognition locale "en-PK" is not a Chrome speech locale, so start()
//    failed with language-not-supported and the old handler labelled every
//    error "unsupported". Roman Urdu now recognises with ur-PK, English
//    with en-US, and a language error retries once with en-US.
// 2. Every recognition error used to collapse into one vague state.
//    Each error code now maps to specific English recovery guidance.
// 3. Long answers were spoken as one utterance, which Chrome pauses or
//    drops. Answers are chunked into short sentences and spoken in order.
// 4. Voice picking used a stale voice list; pickVoice always receives the
//    fresh list and falls back by language family.
import type { AssistantLanguage } from "@/lib/voice";

export function recognitionLangFor(lang: AssistantLanguage): string {
  return lang === "english" ? "en-US" : "ur-PK";
}
export function synthesisLangFor(lang: AssistantLanguage): string {
  return lang === "english" ? "en-US" : "ur-PK";
}

export type VoiceErrorKind =
  | "permission-denied" | "no-speech" | "no-microphone" | "network"
  | "language" | "aborted" | "unsupported" | "unknown";

export function classifyVoiceError(code: string | undefined): VoiceErrorKind {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed": return "permission-denied";
    case "no-speech": return "no-speech";
    case "audio-capture": return "no-microphone";
    case "network": return "network";
    case "language-not-supported": return "language";
    case "aborted": return "aborted";
    default: return "unknown";
  }
}

export function voiceErrorGuidance(kind: VoiceErrorKind): string {
  switch (kind) {
    case "permission-denied":
      return "Microphone permission is blocked. Tap the lock or tune icon in the browser address bar, allow Microphone for avadaone.vercel.app, then tap the mic again. On mobile: browser Settings, Site settings, Microphone, Allow. You can also type your command below, everything works by text.";
    case "no-speech":
      return "I could not hear anything. Tap the mic and speak close to the phone or laptop, in a quiet place. Or type your command below.";
    case "no-microphone":
      return "No microphone was found on this device. Connect a headset or use another device, or type your command below.";
    case "network":
      return "Voice recognition needs internet and the connection dropped. Check your internet, tap the mic again, or type your command below.";
    case "language":
      return "That voice language is not available in this browser, so I switched the listening language. Tap the mic and speak again, or type below.";
    case "aborted":
      return "Listening stopped. Tap the mic whenever you are ready, or type your command below.";
    case "unsupported":
      return "This browser does not support voice recognition. Use Chrome on Android or desktop for voice. Typing below works fully in every browser.";
    default:
      return "Voice hit a problem. Tap the mic to try again, or type your command below, everything works by text.";
  }
}

export function chunkSpeech(text: string, maxLen = 180): string[] {
  const clean = text.replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const sentences = clean.match(/[^.!?۔]+[.!?۔]*/g) ?? [clean];
  const chunks: string[] = [];
  let current = "";
  for (const raw of sentences) {
    const sentence = raw.trim();
    if (!sentence) continue;
    if (sentence.length > maxLen) {
      if (current) { chunks.push(current); current = ""; }
      for (let i = 0; i < sentence.length; i += maxLen) {
        chunks.push(sentence.slice(i, i + maxLen).trim());
      }
      continue;
    }
    if (current && current.length + 1 + sentence.length > maxLen) {
      chunks.push(current); current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current) chunks.push(current);
  return chunks.filter(Boolean);
}

type VoiceLike = { name: string; lang: string };
export function pickVoice<T extends VoiceLike>(voices: T[], lang: string, preferredName = ""): T | undefined {
  if (!voices.length) return undefined;
  const preferred = voices.find((v) => v.name === preferredName);
  if (preferred) return preferred;
  const exact = voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase());
  if (exact) return exact;
  const family = lang.split("-")[0].toLowerCase();
  const sameFamily = voices.find((v) => v.lang.toLowerCase().startsWith(family));
  if (sameFamily) return sameFamily;
  // Roman Urdu answers read fine with an English voice when no Urdu voice exists.
  return voices.find((v) => v.lang.toLowerCase().startsWith("en")) ?? voices[0];
}

export function mergeTranscript(results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>): { text: string; final: boolean } {
  let text = "";
  let final = false;
  for (let i = 0; i < results.length; i++) {
    text += results[i][0]?.transcript ?? "";
    if (results[i].isFinal) final = true;
  }
  return { text: text.trim(), final };
}
