import { Tree, readJson, updateJson } from '@nx/devkit';

/**
 * Updates or creates root tsconfig.json and adds project reference. Also
 * creates root tsconfig.base.json when project configs need it.
 *
 * This ensures Nx TypeScript sync (@nx/js:typescript-sync) can function
 * properly by maintaining the root solution-style tsconfig.json with
 * references to all TypeScript projects in the workspace.
 *
 * The root tsconfig.json serves as a "solution file" in TypeScript's
 * project references system, enabling:
 * - IDEs to understand the full project structure
 * - TypeScript compiler to build projects in the correct order
 * - Nx to automatically maintain dependency relationships
 *
 * @param tree - Nx virtual file system
 * @param projectRoot - Root directory of the project to add (e.g., 'apps/my-app')
 *
 * @example
 * ```typescript
 * updateRootTsconfig(tree, 'apps/my-astro-app');
 * // Creates or updates root tsconfig.json with reference to apps/my-astro-app
 * ```
 */
export function updateRootTsconfig(tree: Tree, projectRoot: string): void {
  ensureRootTsconfigBase(tree);

  // Create root tsconfig.json if it doesn't exist
  if (!tree.exists('tsconfig.json')) {
    tree.write(
      'tsconfig.json',
      JSON.stringify(
        {
          extends: './tsconfig.base.json',
          compileOnSave: false,
          files: [],
          include: [],
          references: [],
        },
        null,
        2,
      ),
    );
  }

  // Add project reference
  updateJson(tree, 'tsconfig.json', (json) => {
    // Ensure references array exists
    if (!json.references) {
      json.references = [];
    }

    // Add reference if it doesn't already exist
    const refPath = `./${projectRoot}`;
    const exists = json.references.some((ref: any) => ref.path === refPath);

    if (!exists) {
      json.references.push({ path: refPath });
    }

    return json;
  });
}

/**
 * Returns the root config that project configs should extend.
 *
 * Nx reads path aliases from tsconfig.base.json when it exists, so creating
 * one next to a root tsconfig.json that holds the workspace options would
 * hide them. Such a tsconfig.json is extended directly instead.
 */
export function getRootTsconfigToExtend(
  tree: Tree,
): 'tsconfig.base.json' | 'tsconfig.json' {
  if (tree.exists('tsconfig.base.json') || !tree.exists('tsconfig.json')) {
    return 'tsconfig.base.json';
  }

  const { extends: parents } = readJson<{ extends?: string | string[] }>(
    tree,
    'tsconfig.json',
  );
  const extendsBase = [parents ?? []]
    .flat()
    .some((parent) => /^\.\/tsconfig\.base(\.json)?$/.test(parent));

  return extendsBase ? 'tsconfig.base.json' : 'tsconfig.json';
}

function ensureRootTsconfigBase(tree: Tree): void {
  if (
    getRootTsconfigToExtend(tree) === 'tsconfig.base.json' &&
    !tree.exists('tsconfig.base.json')
  ) {
    tree.write(
      'tsconfig.base.json',
      JSON.stringify({ compilerOptions: {} }, null, 2) + '\n',
    );
  }
}
