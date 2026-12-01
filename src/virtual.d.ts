declare module 'virtual:katakata-content' {
  import type { Pack } from './core/types';
  export const packs: Pack[];
  export const audioClips: string[];
}

declare module 'virtual:katakata-guru' {
  export const index: { chapters: Array<{ chapter: number; id: string }>; stages: Array<{ id: string; stage: number; after_chapter: number; title: { en: string; ja?: string } }> };
  export const loaders: Record<string, () => Promise<{ default: unknown }>>;
}
