// The learner's own voice, for Cakap: a recording lives in this page's memory only. It is never saved, exported or sent, the microphone is on
// only while recording, and everything is let go when the screen is left (`forget`).
export type RecorderState = 'idle' | 'recording';

/** The longest recording, in milliseconds: a line, not a speech. */
export const RECORD_MAX = 20_000;

export const canRecord = (): boolean => typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

export class Recorder {
  state: RecorderState = 'idle';
  private rec: MediaRecorder | null = null;
  private urls = new Map<string, string>();
  private timer = 0;
  private gone = false;

  /** Records under a name until `stop` (or RECORD_MAX). Resolves when the recording is ready, false when there is none; throws when the microphone is refused. */
  async record(name: string, onStart: () => void): Promise<boolean> {
    if (this.state === 'recording') return false;
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const release = () => stream.getTracks().forEach((t) => t.stop());
    if (this.gone) return release(), false;
    return new Promise((resolve, reject) => {
      const parts: Blob[] = [];
      let rec: MediaRecorder;
      try {
        rec = new MediaRecorder(stream);
      } catch (e) {
        release();
        return reject(e);
      }
      rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
      rec.onstop = () => {
        clearTimeout(this.timer);
        release();
        this.state = 'idle';
        this.rec = null;
        if (this.gone || !parts.length) return resolve(false);
        this.drop(name);
        this.urls.set(name, URL.createObjectURL(new Blob(parts, { type: rec.mimeType || 'audio/webm' })));
        resolve(true);
      };
      this.rec = rec;
      this.state = 'recording';
      rec.start();
      this.timer = window.setTimeout(() => this.stop(), RECORD_MAX);
      onStart();
    });
  }

  stop(): void {
    if (this.rec?.state === 'recording') this.rec.stop();
  }

  has(name: string): boolean {
    return this.urls.has(name);
  }

  private audio: HTMLAudioElement | null = null;
  /** Plays a recording to its end. */
  play(name: string): Promise<void> {
    const url = this.urls.get(name);
    if (!url) return Promise.resolve();
    this.quiet();
    const a = (this.audio = new Audio(url));
    return new Promise((done) => {
      a.onended = a.onerror = a.onpause = () => done();
      a.play().catch(() => done());
    });
  }

  quiet(): void {
    this.audio?.pause();
    this.audio = null;
  }

  private drop(name: string): void {
    const old = this.urls.get(name);
    if (old) URL.revokeObjectURL(old);
    this.urls.delete(name);
  }

  /** The screen is left: every recording goes. */
  forget(): void {
    this.gone = true;
    this.stop();
    this.quiet();
    for (const name of [...this.urls.keys()]) this.drop(name);
  }
}
