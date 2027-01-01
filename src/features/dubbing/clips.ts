import missingPizza from '@/content/clips/missing-pizza.json';
import stillOnMute from '@/content/clips/still-on-mute.json';
import wrongPlanet from '@/content/clips/wrong-planet.json';

export type RoleId = 'A' | 'B';
export type ClipTheme = 'animals' | 'office' | 'everyday' | 'space' | 'mystery';

export interface Cue {
  role: RoleId;
  inMs: number;
  outMs: number;
  text: string;
  /** Set when the player wrote this line. */
  rewritten?: boolean;
}

export interface Clip {
  id: string;
  version: number;
  title: string;
  tagline: string;
  themes: ClipTheme[];
  durationMs: number;
  language: string;
  /** `test`: contains placeholder media that must be replaced before launch. */
  assetStatus: 'test' | 'cleared';
  video: string;
  backing: string;
  poster: string;
  sample: string;
  roles: Record<RoleId, string>;
  cues: Cue[];
}

/** The library, in display order. Add a manifest in src/content/clips. */
export const CLIPS = [missingPizza, stillOnMute, wrongPlanet] as Clip[];
export const DEFAULT_CLIP = CLIPS[0];

/** Filter order on the homepage. Themes with no clips are not shown. */
export const CLIP_THEMES: ClipTheme[] = [
  'animals',
  'office',
  'everyday',
  'space',
  'mystery',
];

export const getClip = (id: string) => CLIPS.find((clip) => clip.id === id);

export const nextClip = (id: string) =>
  CLIPS[(CLIPS.findIndex((clip) => clip.id === id) + 1) % CLIPS.length];

/** Versioned path, so a re-cut clip never changes media someone is using. */
export const clipAsset = (clip: Clip, file: string) =>
  `/clips/${clip.id}/v${clip.version}/${file}`;
