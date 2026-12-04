// Only the manifest is read, at build time; the plugin has no importable name here.
// eslint-disable-next-line @nx/enforce-module-boundaries
import manifest from '../../../nx-astro/package.json';

export interface VersionRange {
  range: string;
  majors: number[];
  first: number;
  last: number;
}

/** Reads a range such as `>=22.0.0 <25.0.0`. */
function majorsOf(name: string, range: string): VersionRange {
  const match = /^>=(\d+)\.0\.0 <(\d+)\.0\.0$/.exec(range);
  if (!match) throw new Error(`Cannot read the ${name} range "${range}"`);
  const [first, last] = [Number(match[1]), Number(match[2]) - 1];
  const majors = Array.from({ length: last - first + 1 }, (_, i) => first + i);
  return { range, majors, first, last };
}

export const version: string = manifest.version;
/** The Nx plugin registry asks plugins not to depend on `nx`: `@nx/devkit` sets its range. */
export const nx = majorsOf('@nx/devkit', manifest.dependencies['@nx/devkit']);
export const astro = majorsOf('astro', manifest.peerDependencies.astro);
