export interface Thread {
  /** Human-readable thread name */
  n: string;
  /** Thread accent color */
  c: string;
  /** Ghost/background label */
  g: string;
}

export interface Song {
  id: string;
  /** Title */
  t: string;
  /** Year */
  y: number;
  /** Album */
  a: string;
  /** Thread keys (first is primary) */
  th: string[];
  /** Description / story blurb */
  d: string;
}

export interface Link {
  /** Source song id */
  s: string;
  /** Target song id */
  t: string;
  /** Thread key */
  th: string;
  /** Connection note */
  note: string;
}

export interface Artist {
  name: string;
  threads: Record<string, Thread>;
  songs: Song[];
  links: Link[];
}

export type Artists = Record<string, Artist>;
