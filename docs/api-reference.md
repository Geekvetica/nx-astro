# API Reference

Complete technical reference for the nx-astro plugin including all schemas, types, and configuration options.

## Table of Contents

- [Generator Schemas](#generator-schemas)
- [Executor Schemas](#executor-schemas)
- [Plugin Options Schema](#plugin-options-schema)
- [TypeScript Types](#typescript-types)

---

## Generator Schemas

### Init Generator

Initialize the nx-astro plugin in an Nx workspace.

**Schema ID**: `NxAstroInit`

#### Properties

| Property          | Type      | Default    | Required | Description                                               |
| ----------------- | --------- | ---------- | -------- | --------------------------------------------------------- |
| `skipPackageJson` | `boolean` | `false`    | No       | Skip adding Astro dependencies to package.json            |
| `astroVersion`    | `string`  | `"latest"` | No       | Major Astro version to install: `5`, `6`, `7` or `latest` |

#### Usage

```bash
nx g @geekvetica/nx-astro:init
nx g @geekvetica/nx-astro:init --skipPackageJson
nx g @geekvetica/nx-astro:init --astroVersion=6
```

#### JSON Schema

```json
{
  "$schema": "https://json-schema.org/schema",
  "$id": "NxAstroInit",
  "title": "Initialize the @geekvetica/nx-astro plugin",
  "description": "Initialize the @geekvetica/nx-astro plugin in an Nx workspace by registering the plugin and installing dependencies.",
  "type": "object",
  "properties": {
    "skipPackageJson": {
      "type": "boolean",
      "description": "Skip adding Astro dependencies to package.json",
      "default": false
    },
    "astroVersion": {
      "type": "string",
      "enum": ["5", "6", "7", "latest"],
      "default": "latest",
      "description": "Major Astro version to install",
      "x-prompt": {
        "message": "Which major Astro version would you like to install?",
        "type": "list",
        "items": [
          {
            "value": "latest",
            "label": "Latest (7.x)"
          },
          {
            "value": "7",
            "label": "7.x"
          },
          {
            "value": "6",
            "label": "6.x (Legacy)"
          },
          {
            "value": "5",
            "label": "5.x (Legacy)"
          }
        ]
      }
    }
  },
  "additionalProperties": false
}
```

---

### Application Generator

Create an Astro application, or register one that already exists in the workspace.

**Schema ID**: `NxAstroApplication`

#### Properties

| Property         | Type      | Default     | Required | Description                                                            |
| ---------------- | --------- | ----------- | -------- | ---------------------------------------------------------------------- |
| `name`           | `string`  | -           | **Yes**  | Application name (must match pattern: `^[a-zA-Z][a-zA-Z0-9-]*$`)       |
| `directory`      | `string`  | -           | No       | Directory where the application will be placed (e.g., 'apps/my-app')   |
| `tags`           | `string`  | -           | No       | Tags to add to the project (comma-separated)                           |
| `importExisting` | `boolean` | `false`     | No       | Register an Astro project that already exists at the project directory |
| `template`       | `string`  | `"minimal"` | No       | Starter template. Only `minimal` is accepted                           |
| `skipFormat`     | `boolean` | `false`     | No       | Skip formatting files after generation                                 |
| `astroVersion`   | `string`  | `"latest"`  | No       | Deprecated. Has no effect; use `astroVersion` on `init`                |

#### Template Options

- **minimal**: Basic starter with essential files (the only template)

#### Usage

```bash
# Create minimal app
nx g @geekvetica/nx-astro:application my-app

# Register an existing project already in apps/existing-app
nx g @geekvetica/nx-astro:application existing-app --importExisting

# Custom directory
nx g @geekvetica/nx-astro:application my-app --directory=apps/sites/my-app
```

#### JSON Schema

```json
{
  "$schema": "http://json-schema.org/schema",
  "$id": "NxAstroApplication",
  "title": "Create or import an Astro application",
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "description": "Application name",
      "$default": {
        "$source": "argv",
        "index": 0
      },
      "x-prompt": "What name would you like to use for the application?",
      "pattern": "^[a-zA-Z][a-zA-Z0-9-]*$"
    },
    "directory": {
      "type": "string",
      "description": "Directory where the application will be placed (e.g., 'apps/my-app')"
    },
    "tags": {
      "type": "string",
      "description": "Tags to add to the project (comma-separated)"
    },
    "importExisting": {
      "type": "boolean",
      "description": "Import an existing Astro project into the workspace",
      "default": false
    },
    "template": {
      "type": "string",
      "description": "Starter template to use",
      "enum": ["minimal"],
      "default": "minimal"
    },
    "skipFormat": {
      "type": "boolean",
      "description": "Skip formatting files after generation",
      "default": false
    },
    "astroVersion": {
      "type": "string",
      "description": "Deprecated: this option has no effect. The init generator's --astroVersion option chooses the major Astro version.",
      "x-deprecated": "This option has no effect. Use the init generator's --astroVersion option to choose the major Astro version.",
      "enum": ["5", "6", "7", "latest"],
      "default": "latest"
    }
  },
  "required": ["name"]
}
```

---

### Component Generator

Generate an Astro component.

**Schema ID**: `NxAstroComponent`

#### Properties

| Property     | Type      | Default | Required | Description                                                  |
| ------------ | --------- | ------- | -------- | ------------------------------------------------------------ |
| `name`       | `string`  | -       | **Yes**  | Component name (pattern: `^[a-zA-Z][a-zA-Z0-9-_]*$`)         |
| `project`    | `string`  | -       | **Yes**  | The name of the Astro project                                |
| `directory`  | `string`  | -       | No       | Directory path within `src/components` (e.g., 'ui', 'forms') |
| `export`     | `boolean` | `false` | No       | Add an export to `src/components/index.ts`                   |
| `skipFormat` | `boolean` | `false` | No       | Skip formatting files after generation                       |

#### Usage

```bash
# Create component
nx g @geekvetica/nx-astro:component Button --project=my-app

# Create in subdirectory
nx g @geekvetica/nx-astro:component Card --project=my-app --directory=ui

# Create and export
nx g @geekvetica/nx-astro:component Button --project=my-app --export
```

#### JSON Schema

```json
{
  "$schema": "http://json-schema.org/schema",
  "$id": "NxAstroComponent",
  "title": "Create an Astro component",
  "type": "object",
  "properties": {
    "name": {
      "type": "string",
      "description": "Component name",
      "$default": {
        "$source": "argv",
        "index": 0
      },
      "x-prompt": "What name would you like to use for the component?",
      "pattern": "^[a-zA-Z][a-zA-Z0-9-_]*$"
    },
    "project": {
      "type": "string",
      "description": "The name of the Astro project",
      "$default": {
        "$source": "projectName"
      },
      "x-prompt": "What is the name of the Astro project?",
      "x-dropdown": "projects"
    },
    "directory": {
      "type": "string",
      "description": "Directory path within src/components where the component will be placed (e.g., 'ui', 'forms', 'ui/buttons')"
    },
    "export": {
      "type": "boolean",
      "description": "Add an export to src/components/index.ts",
      "default": false
    },
    "skipFormat": {
      "type": "boolean",
      "description": "Skip formatting files after generation",
      "default": false
    }
  },
  "required": ["name", "project"]
}
```

---

### Import Generator

Copy an existing Astro project into the workspace and register it.

**Schema ID**: `NxAstroImport`

#### Properties

| Property      | Type      | Default                    | Required | Description                                          |
| ------------- | --------- | -------------------------- | -------- | ---------------------------------------------------- |
| `source`      | `string`  | -                          | **Yes**  | Path to the existing Astro project                   |
| `name`        | `string`  | source folder name         | No       | Project name (pattern: `^[a-zA-Z][a-zA-Z0-9-]*$`)    |
| `directory`   | `string`  | `apps/<name>`              | No       | Destination directory relative to the workspace root |
| `tags`        | `string`  | -                          | No       | Comma-separated tags                                 |
| `importPath`  | `string`  | `@<workspace-name>/<name>` | No       | TypeScript path alias added to `tsconfig.base.json`  |
| `skipInstall` | `boolean` | `false`                    | No       | Skip installing dependencies after import            |
| `skipFormat`  | `boolean` | `false`                    | No       | Skip formatting files after generation               |

#### Usage

```bash
nx g @geekvetica/nx-astro:import --source=../my-astro-app --name=my-app --directory=apps/my-app
```

---

## Executor Schemas

### Dev Executor

Run Astro development server with Hot Module Replacement (HMR).

**Schema ID**: `NxAstroDev`

#### Properties

| Property         | Type                | Default              | Description                                |
| ---------------- | ------------------- | -------------------- | ------------------------------------------ |
| `port`           | `number`            | `4321`               | Development server port                    |
| `host`           | `string \| boolean` | `"localhost"`        | Host address to bind the server to         |
| `open`           | `string \| boolean` | `false`              | Open browser on server start               |
| `root`           | `string`            | project root         | Project root path (usually provided by Nx) |
| `config`         | `string`            | `"astro.config.mjs"` | Path to Astro config file                  |
| `site`           | `string`            | -                    | Site URL for absolute URLs                 |
| `base`           | `string`            | -                    | Base path for deployment                   |
| `verbose`        | `boolean`           | `false`              | Enable verbose output                      |
| `additionalArgs` | `string[]`          | -                    | Additional CLI arguments to pass to Astro  |

#### Usage

```bash
nx dev my-app
nx dev my-app --port=3000
nx dev my-app --host=true --open
```

#### JSON Schema

```json
{
  "$schema": "http://json-schema.org/schema",
  "$id": "NxAstroDev",
  "title": "Run Astro development server",
  "description": "Runs the Astro development server with Hot Module Replacement (HMR) using the `astro dev` command",
  "type": "object",
  "properties": {
    "port": {
      "type": "number",
      "description": "Development server port",
      "default": 4321
    },
    "host": {
      "oneOf": [
        {
          "type": "string"
        },
        {
          "type": "boolean"
        }
      ],
      "description": "Host address to bind the server to (default: localhost)"
    },
    "open": {
      "oneOf": [
        {
          "type": "string"
        },
        {
          "type": "boolean"
        }
      ],
      "description": "Open browser on server start",
      "default": false
    },
    "root": {
      "type": "string",
      "description": "Project root path (usually provided by Nx)"
    },
    "config": {
      "type": "string",
      "description": "Path to Astro config file",
      "default": "astro.config.mjs"
    },
    "site": {
      "type": "string",
      "description": "Site URL for absolute URLs"
    },
    "base": {
      "type": "string",
      "description": "Base path for deployment"
    },
    "verbose": {
      "type": "boolean",
      "description": "Enable verbose output",
      "default": false
    },
    "additionalArgs": {
      "type": "array",
      "description": "Additional CLI arguments to pass to Astro",
      "items": {
        "type": "string"
      }
    }
  },
  "required": []
}
```

---

### Build Executor

Build an Astro project for production.

**Schema ID**: `NxAstroBuild`

#### Properties

| Property                              | Type       | Default              | Description                                                                      |
| ------------------------------------- | ---------- | -------------------- | -------------------------------------------------------------------------------- |
| `outputPath`                          | `string`   | from config          | Passed to Astro as `--outDir`; a relative path is relative to the project folder |
| `mode`                                | `string`   | -                    | Passed to Astro as `--mode`                                                      |
| `root`                                | `string`   | project root         | Project root path                                                                |
| `config`                              | `string`   | `"astro.config.mjs"` | Path to Astro config file                                                        |
| `site`                                | `string`   | -                    | Site URL for absolute URLs                                                       |
| `base`                                | `string`   | -                    | Base path for deployment                                                         |
| `sourcemap`                           | `boolean`  | `false`              | Accepted by the schema but ignored by the executor                               |
| `clean`                               | `boolean`  | `true`               | Accepted by the schema but ignored by the executor                               |
| `verbose`                             | `boolean`  | `false`              | Enable verbose output                                                            |
| `additionalArgs`                      | `string[]` | -                    | Additional CLI arguments                                                         |
| `generatePackageJson`                 | `boolean`  | `false`              | Generate `package.json` and lockfile in the output path                          |
| `includeDevDependenciesInPackageJson` | `boolean`  | `false`              | Include `devDependencies` in the generated `package.json`                        |
| `skipOverrides`                       | `boolean`  | `false`              | Skip the `overrides` field in the generated `package.json`                       |
| `skipPackageManager`                  | `boolean`  | `false`              | Skip the `packageManager` field in the generated `package.json`                  |

#### Usage

```bash
nx build my-app
nx build my-app --outputPath=dist/custom
nx build my-app --verbose
```

#### JSON Schema

```json
{
  "$schema": "http://json-schema.org/schema",
  "$id": "NxAstroBuild",
  "title": "Build an Astro project for production",
  "description": "Builds an Astro project using the `astro build` command",
  "type": "object",
  "properties": {
    "outputPath": {
      "type": "string",
      "description": "Override the default output directory (default from astro.config)"
    },
    "mode": {
      "type": "string",
      "enum": ["static", "server"],
      "description": "Build mode: 'static' for static site generation, 'server' for SSR"
    },
    "verbose": {
      "type": "boolean",
      "description": "Enable verbose output",
      "default": false
    },
    "root": {
      "type": "string",
      "description": "Project root path (usually provided by Nx)"
    },
    "config": {
      "type": "string",
      "description": "Path to Astro config file",
      "default": "astro.config.mjs"
    },
    "site": {
      "type": "string",
      "description": "Site URL for absolute URLs"
    },
    "base": {
      "type": "string",
      "description": "Base path for deployment"
    },
    "sourcemap": {
      "type": "boolean",
      "description": "Generate source maps",
      "default": false
    },
    "clean": {
      "type": "boolean",
      "description": "Clean output directory before build",
      "default": true
    },
    "additionalArgs": {
      "type": "array",
      "description": "Additional CLI arguments to pass to Astro",
      "items": {
        "type": "string"
      }
    },
    "generatePackageJson": {
      "type": "boolean",
      "description": "Generate package.json and lockfile in the output path",
      "default": false
    },
    "includeDevDependenciesInPackageJson": {
      "type": "boolean",
      "description": "Include devDependencies in generated package.json",
      "default": false
    },
    "skipOverrides": {
      "type": "boolean",
      "description": "Skip overrides field in generated package.json",
      "default": false
    },
    "skipPackageManager": {
      "type": "boolean",
      "description": "Skip packageManager field in generated package.json",
      "default": false
    }
  },
  "required": []
}
```

---

### Preview Executor

Preview a built Astro project.

**Schema ID**: `NxAstroPreview`

#### Properties

| Property         | Type                | Default              | Description               |
| ---------------- | ------------------- | -------------------- | ------------------------- |
| `port`           | `number`            | `4321`               | Preview server port       |
| `host`           | `string \| boolean` | `"localhost"`        | Host address              |
| `root`           | `string`            | project root         | Project root path         |
| `config`         | `string`            | `"astro.config.mjs"` | Path to Astro config      |
| `outputPath`     | `string`            | from config          | Output directory to serve |
| `site`           | `string`            | -                    | Site URL                  |
| `base`           | `string`            | -                    | Base path                 |
| `open`           | `string \| boolean` | `false`              | Open browser              |
| `verbose`        | `boolean`           | `false`              | Verbose output            |
| `additionalArgs` | `string[]`          | -                    | Additional arguments      |

#### Usage

```bash
nx preview my-app
nx preview my-app --port=3000 --open
```

---

### Check Executor

Run Astro type checking and diagnostics.

**Schema ID**: `NxAstroCheck`

#### Properties

| Property         | Type       | Default              | Description                                       |
| ---------------- | ---------- | -------------------- | ------------------------------------------------- |
| `watch`          | `boolean`  | `false`              | Run in watch mode for continuous checking         |
| `tsconfig`       | `string`   | -                    | Path to TypeScript config                         |
| `root`           | `string`   | project root         | Project root path                                 |
| `config`         | `string`   | `"astro.config.mjs"` | Path to Astro config                              |
| `verbose`        | `boolean`  | `false`              | Verbose output                                    |
| `additionalArgs` | `string[]` | -                    | Additional arguments                              |
| `autoInstall`    | `boolean`  | `false`              | Install `@astrojs/check` automatically if missing |

#### Usage

```bash
nx check my-app
nx check my-app --watch
nx check my-app --verbose
```

---

### Test Executor

Run tests using Vitest for an Astro project.

**Schema ID**: none (the test executor schema has no `$id`)

#### Properties

| Property          | Type       | Default      | Description                                                                                        |
| ----------------- | ---------- | ------------ | -------------------------------------------------------------------------------------------------- |
| `testPathPattern` | `string`   | -            | Test file pattern to match (regex)                                                                 |
| `watch`           | `boolean`  | `false`      | Watch mode for continuous testing                                                                  |
| `coverage`        | `boolean`  | `false`      | Generate coverage reports                                                                          |
| `ci`              | `boolean`  | `false`      | CI mode (non-interactive)                                                                          |
| `root`            | `string`   | project root | Project root path                                                                                  |
| `config`          | `string`   | -            | Path to Vitest config                                                                              |
| `reporter`        | `string`   | -            | Reporter to use                                                                                    |
| `run`             | `boolean`  | -            | Accepted by the schema but not read by the executor, which runs `vitest run` unless `watch` is set |
| `verbose`         | `boolean`  | `false`      | Verbose output                                                                                     |
| `additionalArgs`  | `string[]` | -            | Additional arguments                                                                               |

#### Usage

```bash
nx test my-app
nx test my-app --coverage
nx test my-app --watch
nx test my-app --ci
```

---

### Sync Executor

Generate TypeScript types for Content Collections and Astro features.

**Schema ID**: `NxAstroSync`

#### Properties

| Property         | Type       | Default              | Description          |
| ---------------- | ---------- | -------------------- | -------------------- |
| `root`           | `string`   | project root         | Project root path    |
| `config`         | `string`   | `"astro.config.mjs"` | Path to Astro config |
| `verbose`        | `boolean`  | `false`              | Verbose output       |
| `additionalArgs` | `string[]` | -                    | Additional arguments |

#### Usage

```bash
nx run my-app:sync
nx run my-app:sync --verbose
```

---

## Plugin Options Schema

Configuration options for the nx-astro plugin in `nx.json`.

### Properties

| Property            | Type     | Default     | Description                           |
| ------------------- | -------- | ----------- | ------------------------------------- |
| `devTargetName`     | `string` | `"dev"`     | Name of the development server target |
| `buildTargetName`   | `string` | `"build"`   | Name of the production build target   |
| `previewTargetName` | `string` | `"preview"` | Name of the preview server target     |
| `checkTargetName`   | `string` | `"check"`   | Name of the type checking target      |
| `testTargetName`    | `string` | `"test"`    | Name of the testing target            |
| `syncTargetName`    | `string` | `"sync"`    | Name of the content sync target       |

### Usage

```json
{
  "plugins": [
    {
      "plugin": "@geekvetica/nx-astro",
      "options": {
        "devTargetName": "serve",
        "buildTargetName": "compile",
        "checkTargetName": "type-check"
      }
    }
  ]
}
```

### TypeScript Interface

```typescript
export interface AstroPluginOptions {
  devTargetName?: string;
  buildTargetName?: string;
  previewTargetName?: string;
  checkTargetName?: string;
  testTargetName?: string;
  syncTargetName?: string;
}
```

---

## TypeScript Types

### Plugin Options

```typescript
// src/types/plugin-options.ts

export interface AstroPluginOptions {
  /**
   * Name of the target for running the Astro development server.
   * @default "dev"
   */
  devTargetName?: string;

  /**
   * Name of the target for building the Astro project for production.
   * @default "build"
   */
  buildTargetName?: string;

  /**
   * Name of the target for previewing the built Astro project.
   * @default "preview"
   */
  previewTargetName?: string;

  /**
   * Name of the target for running Astro type checking.
   * @default "check"
   */
  checkTargetName?: string;

  /**
   * Name of the target for running tests.
   * @default "test"
   */
  testTargetName?: string;

  /**
   * Name of the target for syncing content collections.
   * @default "sync"
   */
  syncTargetName?: string;
}
```

### Generator Schemas

```typescript
// Init Generator
export interface InitGeneratorSchema {
  skipPackageJson?: boolean;
  astroVersion?: '5' | '6' | '7' | 'latest';
}

// Application Generator
export interface ApplicationGeneratorSchema {
  name: string;
  directory?: string;
  tags?: string;
  importExisting?: boolean;
  template?: 'minimal';
  skipFormat?: boolean;
  /** @deprecated Has no effect. */
  astroVersion?: '5' | '6' | '7' | 'latest';
}

// Import Generator
export interface ImportGeneratorSchema {
  source: string;
  name?: string;
  directory?: string;
  tags?: string;
  importPath?: string;
  skipInstall?: boolean;
  skipFormat?: boolean;
}

// Component Generator
export interface ComponentGeneratorSchema {
  name: string;
  project: string;
  directory?: string;
  export?: boolean;
  skipFormat?: boolean;
}
```

### Executor Schemas

```typescript
// Dev Executor
export interface DevExecutorSchema {
  port?: number;
  host?: string | boolean;
  open?: string | boolean;
  root?: string;
  config?: string;
  site?: string;
  base?: string;
  verbose?: boolean;
  additionalArgs?: string[];
}

// Build Executor
export interface BuildExecutorSchema {
  outputPath?: string;
  mode?: 'static' | 'server';
  root?: string;
  config?: string;
  site?: string;
  base?: string;
  sourcemap?: boolean;
  clean?: boolean;
  verbose?: boolean;
  additionalArgs?: string[];
  generatePackageJson?: boolean;
  includeDevDependenciesInPackageJson?: boolean;
  skipOverrides?: boolean;
  skipPackageManager?: boolean;
}

// Preview Executor
export interface PreviewExecutorSchema {
  port?: number;
  host?: string | boolean;
  root?: string;
  config?: string;
  outputPath?: string;
  site?: string;
  base?: string;
  open?: string | boolean;
  verbose?: boolean;
  additionalArgs?: string[];
}

// Check Executor
export interface CheckExecutorSchema {
  watch?: boolean;
  tsconfig?: string;
  root?: string;
  config?: string;
  verbose?: boolean;
  additionalArgs?: string[];
  autoInstall?: boolean;
}

// Test Executor
export interface TestExecutorSchema {
  testPathPattern?: string;
  watch?: boolean;
  coverage?: boolean;
  ci?: boolean;
  root?: string;
  config?: string;
  reporter?: string;
  run?: boolean;
  verbose?: boolean;
  additionalArgs?: string[];
}

// Sync Executor
export interface SyncExecutorSchema {
  root?: string;
  config?: string;
  verbose?: boolean;
  additionalArgs?: string[];
}
```

---

## Task Inference

The plugin uses `createNodesV2` to automatically infer tasks.

### Detection Pattern

```typescript
export const ASTRO_CONFIG_GLOB = '**/astro.config.{mjs,js,ts}';
```

### Inferred Target Structure

```typescript
interface InferredTarget {
  executor: string;
  options?: Record<string, any>;
  inputs?: (string | { externalDependencies: string[] })[];
  outputs?: string[];
  cache?: boolean;
  dependsOn?: string[];
}
```

### Example Inferred Configuration

This is what `buildAstroTasks` in `utils/task-builder.ts` returns (the `test` target only when `vitest` is in the project or workspace root `package.json`):

```typescript
const inferredTasks = {
  dev: {
    executor: '@geekvetica/nx-astro:dev',
    options: {},
    cache: false,
  },
  build: {
    executor: '@geekvetica/nx-astro:build',
    options: {},
    inputs: ['production', '^production', '{projectRoot}/package.json', { externalDependencies: ['astro'] }],
    outputs: ['{workspaceRoot}/dist/{projectRoot}'],
    cache: true,
    dependsOn: ['^build'],
  },
  preview: {
    executor: '@geekvetica/nx-astro:preview',
    options: {},
    cache: false,
    dependsOn: ['build'],
  },
  check: {
    executor: '@geekvetica/nx-astro:check',
    options: {},
    inputs: ['default', '^production', { externalDependencies: ['astro', 'typescript'] }],
    cache: true,
    dependsOn: ['sync'],
  },
  sync: {
    executor: '@geekvetica/nx-astro:sync',
    options: {},
    inputs: ['{projectRoot}/src/content/**/*', { externalDependencies: ['astro'] }],
    outputs: [], // a cache hit restores nothing; use --skip-nx-cache to force a run
    cache: true,
  },
  test: {
    executor: '@geekvetica/nx-astro:test',
    options: {},
    inputs: ['default', '^production'],
    cache: true,
  },
};
```

The `dependsOn` entries use the default target names even when you rename targets with the plugin options.

---

## Next Steps

- [Configuration Guide](./configuration.md) - Configure your projects
- [Generators Guide](./generators.md) - Use generators
- [Executors Guide](./executors.md) - Run tasks
- [Examples](./examples.md) - See real-world usage
