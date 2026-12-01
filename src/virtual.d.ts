declare module 'virtual:katakata-content' {
  import type { Pack } from './core/types';
  export const packs: Pack[];
  export const audioClips: string[];
}

declare module 'virtual:katakata-guru' {
  export const guru: unknown[];
  export const stages: unknown[];
}
