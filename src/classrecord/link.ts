// A class carried from one app to the other. The two apps are on two addresses, so neither can read the other's storage. The teacher
// presses «Add to the other app», which opens it with the class after the # of the address: the part of an address that a browser never
// sends to any server. The student is an id, not a name. An iPhone's home-screen apps keep a storage of their own that a link does not
// reach, so the same thing can also go by file.
import { cleanRecords, type ClassRecord } from './format';

export const CLASS_FILE_KIND = 'class-records';
/** Unpacked, a class is some tens of kB. Anything past this is not one. */
const MAX_BYTES = 3_000_000;

export interface ClassBundle {
  kind: typeof CLASS_FILE_KIND;
  v: 1;
  records: ClassRecord[];
}

const b64 = (u: Uint8Array): string => {
  let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const unb64 = (s: string): Uint8Array => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** Read a stream to its end, or give up past `max` bytes. */
async function drain(rs: ReadableStream<Uint8Array>, max: number): Promise<Uint8Array> {
  const parts: Uint8Array[] = [];
  let n = 0;
  const rd = rs.getReader();
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    n += value.length;
    if (n > max) {
      await rd.cancel();
      throw new Error('too big');
    }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

const bytes = (u: Uint8Array): ReadableStream<Uint8Array> => new Blob([u as Uint8Array<ArrayBuffer>]).stream() as ReadableStream<Uint8Array>;

/** zlib-compressed bytes, or null on a browser that cannot (the caller then leaves them as they are). */
export async function deflate(u: Uint8Array): Promise<Uint8Array | null> {
  if (typeof CompressionStream === 'undefined') return null;
  try {
    return await drain(bytes(u).pipeThrough(new CompressionStream('deflate') as unknown as TransformStream<Uint8Array, Uint8Array>), Infinity);
  } catch {
    return null;
  }
}

export function bundle(records: ClassRecord[]): ClassBundle {
  return { kind: CLASS_FILE_KIND, v: 1, records };
}

/** Text for the address: «z…» compressed, «j…» plain. */
export async function packText(text: string): Promise<string> {
  const raw = new TextEncoder().encode(text);
  const z = await deflate(raw);
  return z ? 'z' + b64(z) : 'j' + b64(raw);
}
export async function unpackText(s: string): Promise<string | null> {
  try {
    const u = unb64(s.slice(1));
    if (s[0] === 'j') return u.length > MAX_BYTES ? null : new TextDecoder().decode(u);
    if (s[0] !== 'z' || typeof DecompressionStream === 'undefined') return null;
    return new TextDecoder().decode(await drain(bytes(u).pipeThrough(new DecompressionStream('deflate') as unknown as TransformStream<Uint8Array, Uint8Array>), MAX_BYTES));
  } catch {
    return null;
  }
}
export const packRecords = (records: ClassRecord[]): Promise<string> => packText(JSON.stringify(bundle(records)));

export function readBundle(text: string): ClassRecord[] {
  try {
    const x = JSON.parse(text) as { kind?: unknown; records?: unknown };
    return x && x.kind === CLASS_FILE_KIND ? cleanRecords(x.records) : [];
  } catch {
    return [];
  }
}

export const unpackRecords = async (s: string): Promise<ClassRecord[]> => readBundle((await unpackText(s)) ?? '');
