// Device text-to-speech (spec 7, 11.1). Malay voices vary by phone, so we look
// for ms-*, fall back to Indonesian (close, but not the same accent), and use
// recorded clips in public/audio/ms/<card-id>.mp3 when they exist (plan B).
import { audioClips } from 'virtual:katakata-content';
import { course, type Course } from './course';
import { jaSpeech } from './ja';

let voices: SpeechSynthesisVoice[] = [];
let voicesLoaded = false;
let ready: Promise<void> | null = null;
const clips = new Set(audioClips);

export type VoiceKind = 'ms' | 'id' | 'none';

function loadVoices(): Promise<void> {
  if (typeof speechSynthesis === 'undefined') return Promise.resolve();
  return (ready ??= new Promise<void>((resolve) => {
    const grab = () => {
      voices = speechSynthesis.getVoices();
      if (voices.length) resolve();
    };
    grab();
    speechSynthesis.addEventListener?.('voiceschanged', grab);
    setTimeout(() => {
      voices = speechSynthesis.getVoices();
      resolve();
    }, 1500);
  }).then(() => {
    voicesLoaded = true;
  }));
}

function pick(): { voice: SpeechSynthesisVoice | null; kind: VoiceKind } {
  const ms = voices.find((v) => /^ms([-_]|$)/i.test(v.lang)) ?? voices.find((v) => /malay|melayu/i.test(v.name));
  if (ms) return { voice: ms, kind: 'ms' };
  const id = voices.find((v) => /^id([-_]|$)/i.test(v.lang) || /^in([-_]|$)/i.test(v.lang));
  if (id) return { voice: id, kind: 'id' };
  return { voice: null, kind: 'none' };
}

/** An English voice for the English side of Sudah & Selalu: British first (Malaysian English follows it), then any English. */
function pickEn(): SpeechSynthesisVoice | null {
  return voices.find((v) => /^en[-_]GB/i.test(v.lang)) ?? voices.find((v) => /^en[-_]MY/i.test(v.lang)) ?? voices.find((v) => /^en([-_]|$)/i.test(v.lang)) ?? null;
}

/** A Japanese voice for the Japanese course. */
function pickJa(): SpeechSynthesisVoice | null {
  return voices.find((v) => /^ja([-_]|$)/i.test(v.lang)) ?? null;
}
/** The voice, the language tag and the words to say for a text of a course. */
function voiceFor(lang: Course, text: string): { voice: SpeechSynthesisVoice | null; tag: string; say: string } {
  if (lang === 'en') return { voice: pickEn(), tag: 'en-GB', say: text };
  if (lang === 'ja') return { voice: pickJa(), tag: 'ja-JP', say: jaSpeech(text) };
  return { voice: pick().voice, tag: 'ms-MY', say: sayAs(text) };
}

/** Is there an English voice on this device? */
export async function hasEnglishVoice(): Promise<boolean> {
  await loadVoices();
  return pickEn() !== null;
}

export async function voiceKind(): Promise<VoiceKind> {
  await loadVoices();
  return pick().kind;
}

/** Is there a voice for a course on this device? For Malay an Indonesian one counts. */
export async function hasVoice(c: Course): Promise<boolean> {
  await loadVoices();
  return voiceFor(c, '').voice !== null;
}

let rate = 0.9;
export function setRate(r: number): void {
  rate = r;
}

let current: HTMLAudioElement | null = null;

/**
 * Respellings for the device voice only (the screen keeps the real spelling). Malay and Indonesian voices
 * read "khabar" with a harsh kh; Malaysians say "kabar" (Sam, 7 Nov 2026).
 */
const SAY_AS: Array<[RegExp, string]> = [[/\b([Kk])habar/g, '$1abar']];

export function sayAs(text: string): string {
  return SAY_AS.reduce((t, [re, to]) => t.replace(re, to), text);
}

export async function speak(text: string, opts: { slow?: boolean; cardId?: string; lang?: Course } = {}): Promise<void> {
  // No language given: the course on screen (a Malay trainer always runs on the Malay course).
  const lang = opts.lang ?? course;
  const clip = opts.cardId ? `audio/${lang}/${opts.cardId}.mp3` : null;
  if (clip && clips.has(clip)) {
    current?.pause();
    current = new Audio(clip);
    current.playbackRate = opts.slow ? 0.7 : 1;
    await current.play().catch(() => undefined);
    return;
  }
  if (typeof speechSynthesis === 'undefined') return;
  // Once the voices are loaded, speak inside the same tap or key press: iOS only lets speech start from a user gesture,
  // so no await before speechSynthesis.speak() (teacher mode plays on a projector through the device, Sam 17 Nov 2026).
  if (!voicesLoaded) await loadVoices();
  const { voice, tag, say } = voiceFor(lang, text);
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(say.replace(/\s*\/\s*/g, ', ').replace(/[()]/g, ''));
  u.lang = voice?.lang ?? tag;
  if (voice) u.voice = voice;
  u.rate = opts.slow ? Math.max(0.4, rate * 0.6) : rate;
  speechSynthesis.speak(u);
}

/** Read lines out one after another, telling `onLine` which one is being said (-1 when it is over or stopped). */
export async function speakLines(lines: string[], onLine: (i: number) => void, opts: { slow?: boolean; lang?: Course } = {}): Promise<void> {
  const lang = opts.lang ?? course;
  if (typeof speechSynthesis === 'undefined') return;
  if (!voicesLoaded) await loadVoices();
  current?.pause();
  speechSynthesis.cancel();
  lines.forEach((text, i) => {
    const { voice, tag, say } = voiceFor(lang, text);
    const u = new SpeechSynthesisUtterance(say.replace(/\s*\/\s*/g, ', ').replace(/[()]/g, ''));
    u.lang = voice?.lang ?? tag;
    if (voice) u.voice = voice;
    u.rate = opts.slow ? Math.max(0.4, rate * 0.6) : rate;
    u.onstart = () => onLine(i);
    if (i === lines.length - 1) u.onend = () => onLine(-1);
    u.onerror = () => onLine(-1);
    speechSynthesis.speak(u);
  });
}

/** Load the voices early (teacher mode turns on), so the first Play in class speaks at once. */
export function warmVoices(): void {
  void loadVoices();
}

export function stopSpeech(): void {
  current?.pause();
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}
