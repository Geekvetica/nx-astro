// Only the manifest is read, at build time; the plugin has no importable name here.
// eslint-disable-next-line @nx/enforce-module-boundaries
import manifest from '../../../../../nx-astro/package.json';

export interface VersionRange {
  range: string;
  majors: number[];
  first: number;
  last: number;
}

/** Reads a peer range such as `>=22.0.0 <25.0.0`. */
function majorsOf(name: 'nx' | 'astro'): VersionRange {
  const range = manifest.peerDependencies[name];
  const match = /^>=(\d+)\.0\.0 <(\d+)\.0\.0$/.exec(range);
  if (!match) throw new Error(`Cannot read the ${name} peer range "${range}"`);
  const [first, last] = [Number(match[1]), Number(match[2]) - 1];
  const majors = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  return { range, majors, first, last };
}

export const version: string = manifest.version;
export const nx = majorsOf('nx');
export const astro = majorsOf('astro');
