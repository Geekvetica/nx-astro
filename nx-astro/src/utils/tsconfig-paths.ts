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
  for (const parent of findRelativeParents(reader, directory, config)) {
    result = { ...result, ...readEffectivePaths(reader, parent, depth + 1) };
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

/**
 * Every `extends` entry of a tsconfig and of the configs it extends by
 * relative path, as written. Packages are listed but not followed.
 */
export function readExtendsChain(
  reader: TsconfigReader,
  file: string,
  depth = 0,
): string[] {
  const config = reader.read(file);
  if (!config || typeof config !== 'object' || depth > MAX_EXTENDS_DEPTH) {
    return [];
  }

  const parents = findRelativeParents(reader, reader.dirname(file), config);
  return [
    ...listExtends(config),
    ...parents.flatMap((parent) => readExtendsChain(reader, parent, depth + 1)),
  ];
}

/** The files a tsconfig extends by relative path, in order of precedence. */
function findRelativeParents(
  reader: TsconfigReader,
  directory: string,
  config: TsconfigJson,
): string[] {
  return listExtends(config)
    .filter((parent) => parent.startsWith('.'))
    .map((parent) => {
      const file = reader.resolve(directory, parent);
      return [file, `${file}.json`].find((candidate) =>
        reader.isFile(candidate),
      );
    })
    .filter((file) => file !== undefined);
}

function listExtends(config: TsconfigJson): string[] {
  return [config.extends]
    .flat()
    .filter((parent): parent is string => typeof parent === 'string');
}
