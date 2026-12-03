export type TsconfigPaths = Record<string, string[]>;

/** The parts of a tsconfig that matter for resolving path aliases. */
export interface TsconfigJson {
  extends?: unknown;
  compilerOptions?: { paths?: unknown; baseUrl?: unknown };
}

/**
 * Where tsconfig files come from. The walker is shared between code that
 * reads the disk (absolute paths) and code that reads an Nx `Tree`
 * (workspace-relative paths), so file access and path arithmetic are
 * injected.
 */
export interface TsconfigReader {
  /** Parses a tsconfig (comments and trailing commas allowed), if readable. */
  read(file: string): TsconfigJson | undefined;
  isFile(file: string): boolean;
  dirname(file: string): string;
  /** Resolves a relative path against a directory. */
  resolve(directory: string, relative: string): string;
}

export interface EffectivePaths {
  paths?: TsconfigPaths;
  /** Directory of the config that defines `paths`. */
  pathsDir?: string;
  /** `baseUrl` as resolved by the reader, when one is set. */
  baseUrl?: string;
}

const MAX_EXTENDS_DEPTH = 10;

/**
 * Effective `paths` of a tsconfig, following relative `extends` entries the
 * way TypeScript does: the nearest `paths` replaces inherited ones and the
 * nearest `baseUrl` wins. Extends that point at packages are not followed.
 */
export function readEffectivePaths(
  reader: TsconfigReader,
  file: string,
  depth = 0,
): EffectivePaths {
  const config = reader.read(file);
  if (!config || typeof config !== 'object' || depth > MAX_EXTENDS_DEPTH) {
    return {};
  }

  const directory = reader.dirname(file);
  let result: EffectivePaths = {};
  for (const parent of [config.extends].flat()) {
    if (typeof parent !== 'string' || !parent.startsWith('.')) continue;
    const parentFile = reader.resolve(directory, parent);
    const resolved = [parentFile, `${parentFile}.json`].find((candidate) =>
      reader.isFile(candidate),
    );
    if (resolved) {
      result = {
        ...result,
        ...readEffectivePaths(reader, resolved, depth + 1),
      };
    }
  }

  const options = config.compilerOptions;
  if (typeof options?.baseUrl === 'string') {
    result.baseUrl = reader.resolve(directory, options.baseUrl);
  }
  if (options?.paths && typeof options.paths === 'object') {
    result.paths = options.paths as TsconfigPaths;
    result.pathsDir = directory;
  }
  return result;
}
