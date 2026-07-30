import type { Artists } from './types.ts';

export function validateArtists(artists: Artists): string[] {
  const problems: string[] = [];

  for (const [artistKey, artist] of Object.entries(artists)) {
    const threadKeys = new Set(Object.keys(artist.threads));
    const songIds = new Set(artist.songs.map((song) => song.id));

    for (const song of artist.songs) {
      for (const threadKey of song.th) {
        if (!threadKeys.has(threadKey)) {
          problems.push(
            `${artistKey}: song "${song.id}" references missing thread "${threadKey}"`,
          );
        }
      }
    }

    for (const link of artist.links) {
      const linkLabel = `${link.s}->${link.t}`;
      if (!songIds.has(link.s)) {
        problems.push(`${artistKey}: link ${linkLabel} references missing song "${link.s}"`);
      }
      if (!songIds.has(link.t)) {
        problems.push(`${artistKey}: link ${linkLabel} references missing song "${link.t}"`);
      }
      if (!threadKeys.has(link.th)) {
        problems.push(`${artistKey}: link ${linkLabel} references missing thread "${link.th}"`);
      }
    }
  }

  return problems;
}
