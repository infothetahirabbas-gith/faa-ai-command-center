import { describe, expect, it } from "vitest";
import { chunkSpeech, classifyVoiceError, mergeTranscript, pickVoice, recognitionLangFor, synthesisLangFor, voiceErrorGuidance } from "@/lib/voice-engine";

describe("voice agent engine", () => {
  it("uses supported recognition locales, never en-PK", () => {
    expect(recognitionLangFor("roman-urdu")).toBe("ur-PK");
    expect(recognitionLangFor("urdu")).toBe("ur-PK");
    expect(recognitionLangFor("english")).toBe("en-US");
    expect(synthesisLangFor("english")).toBe("en-US");
  });
  it("maps every recognition error to specific English guidance", () => {
    expect(classifyVoiceError("not-allowed")).toBe("permission-denied");
    expect(classifyVoiceError("service-not-allowed")).toBe("permission-denied");
    expect(classifyVoiceError("no-speech")).toBe("no-speech");
    expect(classifyVoiceError("audio-capture")).toBe("no-microphone");
    expect(classifyVoiceError("network")).toBe("network");
    expect(classifyVoiceError("language-not-supported")).toBe("language");
    expect(voiceErrorGuidance("permission-denied")).toContain("allow Microphone");
    expect(voiceErrorGuidance("unsupported")).toContain("Chrome");
  });
  it("chunks long answers for reliable speech synthesis", () => {
    const long = Array.from({ length: 12 }, (_, i) => `Sentence number ${i} has enough words to matter here.`).join(" ");
    const chunks = chunkSpeech(long);
    expect(chunks.length).toBeGreaterThan(1);
    expect(chunks.every((c) => c.length <= 180)).toBe(true);
    expect(chunkSpeech("")).toEqual([]);
  });
  it("picks voices by preference, exact lang, family, then English fallback", () => {
    const voices = [{ name: "A", lang: "en-US" }, { name: "B", lang: "ur-PK" }];
    expect(pickVoice(voices, "ur-PK")?.name).toBe("B");
    expect(pickVoice(voices, "ur-PK", "A")?.name).toBe("A");
    expect(pickVoice([{ name: "A", lang: "en-GB" }], "ur-PK")?.name).toBe("A");
    expect(pickVoice([], "ur-PK")).toBeUndefined();
  });
  it("merges interim and final transcripts", () => {
    const results = Object.assign([Object.assign([{ transcript: "aaj ki " }], { isFinal: false }), Object.assign([{ transcript: "sales do" }], { isFinal: true })], {});
    expect(mergeTranscript(results as never)).toEqual({ text: "aaj ki sales do", final: true });
  });
});

import { normalizeUrduCommand, parseVoiceCommand } from "@/lib/voice";
describe("Urdu script voice commands", () => {
  it("normalizes spoken Urdu to Roman Urdu command words", () => {
    expect(normalizeUrduCommand("آج کی سیلز دکھاؤ")).toContain("aaj");
    expect(parseVoiceCommand("آج کی سیلز دکھاؤ").kind).toBe("sales_today");
    expect(parseVoiceCommand("واٹس ایپ بغیر جواب دکھاؤ").kind).toBe("whatsapp_unanswered");
  });
});
