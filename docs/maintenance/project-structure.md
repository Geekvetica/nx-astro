# Project Structure

This document provides a detailed overview of the `@geekvetica/nx-astro` project structure for maintainers and core contributors.

## Repository Overview

The `nx-astro` repository is an Nx monorepo containing the plugin package and its end-to-end tests. The workspace uses **pnpm** as the package manager and is configured for optimal development experience.

## Directory Layout

```
nx-astro/
├── .github/                       # GitHub configuration
│   └── workflows/
│       ├── ci.yml                 # Continuous integration pipeline
│       ├── release.yml            # Automated release pipeline
│       └── site-image.yml         # Site container image, published to GHCR
│
├── .nx/                           # Nx cache directory (gitignored)
│   └── cache/                     # Task output cache
│
├── apps/site/                     # Landing page and documentation site (Astro, Starlight)
│   ├── src/content/docs/docs/     # User documentation, served under /docs
│   ├── src/styles/                # Geekvetica tokens and the Starlight theme
│   ├── tests/                     # Checks of the built output (node --test)
│   ├── e2e/                       # Browser tests (Playwright)
│   ├── container/                 # nginx image of the built site and its smoke test
│   ├── tools/                     # Preview server and QA start/stop
│   └── BRAND-NOTICE.md            # What the MIT license does not cover
│
├── docs/                          # Documentation
│   ├── api-reference.md           # API documentation
│   ├── architecture.md            # Architecture overview
│   ├── configuration.md           # Configuration reference
│   ├── executors.md               # Executor documentation
│   ├── generators.md              # Generator documentation
│   ├── examples.md                # Usage examples
│   ├── faq.md                     # Frequently asked questions
│   ├── troubleshooting.md         # Troubleshooting guide
│   ├── ci-cd-setup.md             # CI/CD setup guide
│   ├── consuming-project-ci.md    # Consumer CI/CD guide
│   ├── RELEASE-CHECKLIST.md       # Release checklist
│   └── maintenance/               # Maintainer documentation
│       ├── development-setup.md   # Development environment setup
│       ├── release-process.md     # Release process guide
│       └── project-structure.md   # This document
│
├── nx-astro/                      # Main plugin package
│   ├── src/
│   │   ├── executors/             # Nx executors
│   │   ├── generators/            # Nx generators
│   │   ├── types/                 # TypeScript type definitions
│   │   ├── utils/                 # Shared utilities
│   │   ├── dependencies.ts        # createDependencies (graph edges from .astro imports)
│   │   ├── index.ts               # Package entry point
│   │   └── plugin.ts              # Nx plugin implementation
│   ├── executors.json             # Executor registry
│   ├── generators.json            # Generator registry
│   ├── plugin-options.json        # Plugin options schema
│   ├── project.json               # Nx project configuration
│   ├── tsconfig.json              # TypeScript configuration
│   ├── tsconfig.lib.json          # Library-specific TS config
│   ├── tsconfig.spec.json         # Test-specific TS config
│   ├── jest.config.ts             # Jest configuration
│   ├── package.json               # Package metadata
│   └── README.md                  # Package README
│
├── nx-astro-e2e/                  # End-to-end tests
│   ├── src/
│   │   ├── helpers/               # Test helpers
│   │   ├── nx-astro.spec.ts       # E2E test suite (pnpm)
│   │   └── bun.spec.ts            # Bun suite (target e2e-bun)
│   ├── project.json               # Nx project configuration
│   ├── tsconfig.json              # TypeScript configuration
│   ├── tsconfig.spec.json         # Test-specific TS config
│   ├── jest.config.ts             # Jest configuration
│   └── README.md                  # E2E test documentation
│
├── dist/                          # Build output (gitignored)
│   └── nx-astro/                  # Built plugin package
│
├── node_modules/                  # Dependencies (gitignored)
│
├── .ai/agentic.config.json        # Agent workflow settings (see DEC-OPS-001)
├── .gitignore                     # Git ignore rules
├── .prettierrc                    # Prettier configuration
├── .prettierignore                # Prettier ignore rules
├── .editorconfig                  # Editor configuration
├── nx.json                        # Nx workspace configuration
├── package.json                   # Workspace dependencies
├── pnpm-lock.yaml                 # Locked dependencies
├── pnpm-workspace.yaml            # pnpm workspace configuration
├── tsconfig.base.json             # Base TypeScript configuration
├── jest.preset.js                 # Jest preset
├── CHANGELOG.md                   # Version history
├── CLAUDE.md                      # AI assistant context
├── CONTRIBUTING.md                # Contribution guidelines
├── LICENSE                        # MIT License
└── README.md                      # Main documentation
```

## Package: nx-astro

The main plugin package located in `nx-astro/`.

### Package Structure

```
nx-astro/
├── src/
│   ├── executors/                 # Task executors
│   ├── generators/                # Code generators
│   ├── types/                     # Type definitions
│   ├── utils/                     # Utilities
│   ├── dependencies.ts            # createDependencies
│   ├── index.ts                   # Main exports
│   └── plugin.ts                  # Plugin implementation
├── executors.json                 # Executor registry
├── generators.json                # Generator registry
├── plugin-options.json            # Plugin configuration schema
├── package.json                   # Package manifest
└── project.json                   # Nx configuration
```

### Executors Directory

Located in `nx-astro/src/executors/`:

```
executors/
├── build/                         # Build executor
│   ├── executor.ts                # Implementation
│   ├── executor.spec.ts           # Unit tests
│   ├── index.ts                   # Re-export
│   ├── schema.json                # Options schema
│   └── schema.d.ts                # TypeScript types
├── dev/                           # Dev server executor
│   ├── executor.ts
│   ├── executor.spec.ts
│   ├── index.ts
│   ├── schema.json
│   └── schema.d.ts
├── preview/                       # Preview executor
├── check/                         # Type-check executor
├── sync/                          # Sync executor
└── test/                          # Test executor
```

**Executor File Responsibilities:**

- `executor.ts` - Executor implementation (default export)
- `executor.spec.ts` - Unit tests for executor
- `schema.json` - JSON schema defining executor options
- `schema.d.ts` - TypeScript types for options (generated or manual)

### Generators Directory

Located in `nx-astro/src/generators/`:

```
generators/
├── init/                          # Initialize plugin
│   ├── generator.ts               # Implementation
│   ├── generator.spec.ts          # Unit tests
│   ├── index.ts                   # Re-export
│   ├── schema.json                # Options schema
│   └── schema.d.ts                # TypeScript types
├── application/                   # Generate Astro app
│   ├── generator.ts
│   ├── generator.spec.ts
│   ├── schema.json
│   ├── schema.d.ts
│   ├── utils/                     # Option normalization, tsconfig helpers
│   └── files/                     # Template files
│       ├── astro.config.mjs__tmpl__
│       ├── package.json__tmpl__
│       └── src/
├── component/                     # Generate component
└── import/                        # Import an existing Astro project
```

**Generator File Responsibilities:**

- `generator.ts` - Generator implementation with generator function
- `generator.spec.ts` - Unit tests for generator
- `schema.json` - JSON schema defining generator options
- `schema.d.ts` - TypeScript types for options
- `files/` - Template files for code generation
  - `__tmpl__` suffix marks a template file (the suffix is removed on generation)
  - `__name__` tokens are replaced during generation

### Types Directory

Located in `nx-astro/src/types/`:

```
types/
├── astro-config.ts                # Astro config types
└── plugin-options.ts              # Plugin options (AstroPluginOptions)
```

**Purpose:**

- Shared type definitions
- Interfaces for options and configurations

### Utils Directory

Located in `nx-astro/src/utils/`:

```
utils/
├── astro-config-parser.spec.ts
├── astro-config-parser.ts
├── astro-imports.spec.ts
├── astro-imports.ts               # Finds imports in .astro files
├── command-builder.spec.ts
├── command-builder.ts
├── dependency-checker.spec.ts
├── dependency-checker.ts
├── path-utils.spec.ts
├── path-utils.ts
├── specifier-resolver.spec.ts
├── specifier-resolver.ts          # Resolves import specifiers to projects
├── sync-astrojs-deps.spec.ts
├── sync-astrojs-deps.ts
├── task-builder.spec.ts
├── task-builder.ts
├── tsconfig-paths.ts
├── version-compatibility.spec.ts
├── version-compatibility.ts
├── version-detector.spec.ts
└── version-detector.ts
```

**Purpose:**

- Shared utilities used by generators and executors
- File system operations
- Configuration parsing and manipulation
- Version management

### Plugin Implementation

Located in `nx-astro/src/plugin.ts`:

```typescript
// Plugin registration: processes all matching config files in one call.
// Typed with the V2 names, which Nx 22, 23 and 24 all export.
export const createNodesV2: CreateNodesV2<AstroPluginOptions> = [
  '**/astro.config.{mjs,js,ts}',
  async (configFiles, options, context) => {
    // Infer Nx targets from each Astro configuration
  },
];
```

**Purpose:**

- Nx plugin registration
- Automatic target inference
- Project graph integration

### Configuration Files

**executors.json** - Registry of executors:

```json
{
  "executors": {
    "build": {
      "implementation": "./src/executors/build/executor",
      "schema": "./src/executors/build/schema.json",
      "description": "Build an Astro application"
    }
  }
}
```

**generators.json** - Registry of generators:

```json
{
  "generators": {
    "application": {
      "factory": "./src/generators/application/generator",
      "schema": "./src/generators/application/schema.json",
      "description": "Create an Astro application"
    }
  }
}
```

**plugin-options.json** - Schema of the plugin options (the six `*TargetName` options).

## Package: nx-astro-e2e

End-to-end tests located in `nx-astro-e2e/`.

### E2E Structure

```
nx-astro-e2e/
├── src/
│   ├── helpers/
│   │   └── test-utils.ts             # Workspace and command helpers
│   └── nx-astro.spec.ts              # Main test suite
├── fixtures/                         # Test fixtures
├── project.json                      # Nx configuration
├── jest.config.ts                    # Jest configuration
└── README.md                         # E2E documentation
```

### E2E Test Workflow

1. **Setup** (jest global setup, `tools/scripts/start-local-registry.ts`; the `e2e` target builds `nx-astro` first):
   - Copy `dist/nx-astro` to a temp directory, set its version to `0.0.0-e2e` and pack it into a tarball
   - Install the pnpm version pinned in the root `package.json` `packageManager` field into that temp directory and put it first on `PATH`

2. **Test Execution**:
   - Create a temporary Nx workspace with `create-nx-workspace --pm pnpm`
   - Install the plugin from the tarball
   - Run generators and executors
   - Verify outputs

3. **Teardown** (jest global teardown, `tools/scripts/stop-local-registry.ts`):
   - Remove the temp directory and the tarball

### E2E Test Categories

```typescript
describe('nx-astro e2e', () => {
  describe('installation', () => {
    // Test plugin installation
  });

  describe('generators', () => {
    describe('application', () => {
      // Test application generator
    });
    describe('component', () => {
      // Test component generator
    });
  });

  describe('executors', () => {
    describe('build', () => {
      // Test build executor
    });
    describe('dev', () => {
      // Test dev executor
    });
  });
});
```

## Project: site

`apps/site` is generated with and built by this workspace's own plugin, so it depends on `nx-astro` and a broken plugin breaks the site build. A release does not build it. `apps/site/container/` packages the built site as an nginx image; see [Site Image Pipeline](../ci-cd-setup.md#site-image-pipeline).

| Command                              | What it does                                                                                                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm exec nx dev site`              | Development server                                                                                                                                                                                |
| `pnpm exec nx run site:verify`       | Builds the site and checks its output                                                                                                                                                             |
| `pnpm exec nx run site:browser-test` | Builds the site and tests it in Chromium (`pnpm exec playwright install chromium` once); screenshots and a per-test `results.json` are in `apps/site/test-results/`; desktop tests run at 1440 px |
| `pnpm exec nx run site:qa-start`     | Serves the built site on `127.0.0.1:4329` and returns. `SITE_QA_PORT` and `SITE_QA_STATE_DIR` change the port and where the process record is kept                                                |
| `pnpm exec nx run site:qa-stop`      | Stops that server, and only that one                                                                                                                                                              |
| `pnpm exec nx run site:qa-test`      | Runs the browser tests against the server that `site:qa-start` started (port 4329, or `SITE_QA_PORT`), instead of starting their own                                                              |

Astro caches rendered content in `apps/site/node_modules/.astro`. After a change of the code block settings in `astro.config.mjs`, remove that directory: cached pages still point at the old stylesheet, which `site:verify` reports.

## Build System

### Build Configuration

Located in `nx-astro/project.json`:

```json
{
  "targets": {
    "build": {
      "executor": "@nx/js:tsc",
      "outputs": ["{options.outputPath}"],
      "options": {
        "outputPath": "dist/nx-astro",
        "main": "nx-astro/src/index.ts",
        "tsConfig": "nx-astro/tsconfig.lib.json",
        "assets": [
          "nx-astro/*.md",
          {
            "input": "./nx-astro/src",
            "glob": "**/!(*.ts)",
            "output": "./src"
          },
          {
            "input": "./nx-astro",
            "glob": "generators.json",
            "output": "."
          },
          {
            "input": "./nx-astro",
            "glob": "executors.json",
            "output": "."
          }
        ]
      }
    }
  }
}
```

### Build Process

1. **TypeScript Compilation**:
   - Source: `nx-astro/src/**/*.ts`
   - Output: `dist/nx-astro/**/*.js` + `.d.ts` files
   - Compiler: TypeScript via `@nx/js:tsc`

2. **Asset Copying**:
   - Markdown files (`*.md`)
   - JSON schemas (`schema.json`)
   - Template files (`files/`)
   - Registry files (`generators.json`, `executors.json`)

3. **Output Structure**:
   ```
   dist/nx-astro/
   ├── src/
   │   ├── executors/
   │   ├── generators/
   │   ├── types/
   │   ├── utils/
   │   ├── index.js
   │   ├── index.d.ts
   │   ├── plugin.js
   │   └── plugin.d.ts
   ├── executors.json
   ├── generators.json
   ├── package.json
   └── README.md
   ```

### Nx Cache

Nx caches task outputs in `.nx/cache/`:

- Speeds up subsequent builds
- Shared across team members (with Nx Cloud)
- Invalidated when inputs change

**Cache Configuration** (in `nx.json`):

```json
{
  "targetDefaults": {
    "build": {
      "cache": true,
      "inputs": ["default", "^default"],
      "outputs": ["{projectRoot}/dist"]
    },
    "test": {
      "cache": true,
      "inputs": ["default", "^default", "{workspaceRoot}/jest.preset.js"]
    }
  }
}
```

## TypeScript Configuration

### Configuration Hierarchy

```
tsconfig.base.json                 # Base configuration
├── nx-astro/tsconfig.json         # Package configuration
│   ├── tsconfig.lib.json          # Library (build)
│   └── tsconfig.spec.json         # Tests
└── nx-astro-e2e/tsconfig.json     # E2E configuration
    └── tsconfig.spec.json         # E2E tests
```

### tsconfig.base.json

Workspace-level configuration:

```json
{
  "compilerOptions": {
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "paths": {
      "@geekvetica/nx-astro": ["nx-astro/src/index.ts"]
    }
  }
}
```

### Path Aliases

Configured in `tsconfig.base.json` for monorepo imports:

```typescript
// Instead of:
import { something } from '../../nx-astro/src/index';

// Use (the only alias in tsconfig.base.json):
import { something } from '@geekvetica/nx-astro';
```

## Testing Infrastructure

### Jest Configuration

**jest.preset.js** - Workspace preset:

```javascript
module.exports = {
  testMatch: ['**/__tests__/**/*.[jt]s?(x)', '**/?(*.)+(spec|test).[jt]s?(x)'],
  transform: { '^.+\\.[tj]sx?$': 'ts-jest' },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx'],
};
```

**nx-astro/jest.config.ts** - Plugin tests:

```typescript
export default {
  displayName: 'nx-astro',
  preset: '../jest.preset.js',
  testEnvironment: 'node',
  transform: {
    '^.+\\.[tj]s$': 'ts-jest',
  },
  coverageDirectory: '../coverage/nx-astro',
};
```

### Test Coverage

Coverage reports are generated in `coverage/`:

```
coverage/
└── nx-astro/
    ├── coverage-summary.json      # Coverage metrics
    ├── lcov.info                  # LCOV format
    └── index.html                 # HTML report
```

**Coverage Thresholds** (in CI):

- Statements: 80%+
- Branches: 80%+
- Functions: 80%+
- Lines: 80%+

## CI/CD Configuration

### GitHub Workflows

Located in `.github/workflows/`:

**ci.yml** - Continuous Integration:

- Triggers: Push to main, pull requests
- Jobs: Setup, Lint, Test, Build, E2E (Nx 22, 23 and 24), E2E (Bun, Nx 24), Site and CI Success; see `docs/ci-cd-setup.md`
- Duration: ~20 minutes

**release.yml** - Automated Release:

- Triggers: push of a `v*.*.*` tag; manual `workflow_dispatch` re-stages an existing tag
- Jobs: Run Tests and Lint (verifies the release tag), Stage on npm, Create GitHub Release
- Duration: usually 5-10 minutes

**site-image.yml** - Site container image:

- Triggers: push to main and pull requests when site build inputs change; manual runs always
- Jobs: Build site, Build and test image, Publish image (main only)

### Workflow Architecture

```
CI Workflow:
┌─────────┐
│  Setup  │ (Install dependencies, cache)
└────┬────┘
     │
     ├────┬────┬────┬────┐
     │    │    │    │    │
┌────▼──┐ │    │    │    │
│ Lint  │ │    │    │    │
└───────┘ │    │    │    │
     ┌────▼──┐ │    │    │
     │ Test  │ │    │    │
     └───────┘ │    │    │
          ┌────▼──┐ │    │
          │ Build │ │    │
          └────┬──┘ │    │
               │    │    │
          ┌────▼────▼──┐ │
          │    E2E     │ │
          └────────────┘ │
                    ┌────▼──────┐
                    │ CI Success│
                    └───────────┘
```

## Dependency Management

### Workspace Dependencies

Located in root `package.json`:

```json
{
  "dependencies": {
    "@nx/devkit": "24.1.0"
  },
  "devDependencies": {
    "@nx/jest": "24.1.0",
    "@nx/js": "24.1.0",
    "typescript": "6.0.3",
    "jest": "^30.5.2",
    "@types/node": "26.6.11"
  }
}
```

### Plugin Dependencies

Located in `nx-astro/package.json`:

```json
{
  "dependencies": {
    "@nx/devkit": ">=22.0.0 <25.0.0",
    "@nx/js": ">=22.0.0 <25.0.0"
  },
  "peerDependencies": {
    "astro": ">=5.0.0 <8.0.0"
  }
}
```

### Version Management

Dependency versions are managed in:

- `nx-astro/src/utils/version-compatibility.ts` and `version-detector.ts` - Astro version handling
- `nx-astro/package.json` - Nx and Astro ranges for consumers. The Nx range is that of `@nx/devkit`; `nx` is not a dependency or peer dependency, as the Nx plugin registry requires ([DEC-OPS-004](../decisions/maintenance/DEC-OPS-004-no-nx-peer-dependency.md))
- `package.json` files - Build-time dependencies

## Documentation Structure

Located in `docs/`:

### User Documentation

- `README.md` - Getting started
- `generators.md` - Generator reference
- `executors.md` - Executor reference
- `configuration.md` - Configuration options
- `examples.md` - Usage examples
- `faq.md` - Common questions
- `troubleshooting.md` - Issue resolution

### Architecture Documentation

- `architecture.md` - System design
- `architecture-summary.md` - Quick overview
- `api-reference.md` - API documentation

### CI/CD Documentation

- `ci-cd-setup.md` - CI/CD for plugin development
- `consuming-project-ci.md` - CI/CD for plugin users

### Maintainer Documentation

- `maintenance/development-setup.md` - Development environment
- `maintenance/release-process.md` - Release procedures
- `maintenance/project-structure.md` - This document

## Release Artifacts

### Built Package

Located in `dist/nx-astro/` after build:

```
dist/nx-astro/
├── src/                           # Compiled source
├── executors.json                 # Executor registry
├── generators.json                # Generator registry
├── package.json                   # Package manifest
├── README.md                      # Documentation
└── LICENSE                        # License file
```

### Published Package

Published to npm as `@geekvetica/nx-astro`:

- **Registry**: https://registry.npmjs.org
- **Package Page**: https://www.npmjs.com/package/@geekvetica/nx-astro
- **Tarball**: `@geekvetica/nx-astro-{version}.tgz`

## Development Patterns

### Generator Pattern

```typescript
import { Tree, generateFiles, formatFiles } from '@nx/devkit';

export async function myGenerator(tree: Tree, options: Schema) {
  // 1. Normalize options
  const normalizedOptions = normalizeOptions(options);

  // 2. Generate files from templates
  generateFiles(tree, path.join(__dirname, 'files'), projectRoot, normalizedOptions);

  // 3. Update workspace configuration
  updateProjectConfiguration(tree, options.name, config);

  // 4. Format generated files
  await formatFiles(tree);

  // 5. Return installation task (if needed)
  return () => {
    installPackagesTask(tree);
  };
}
```

### Executor Pattern

```typescript
import { ExecutorContext } from '@nx/devkit';

export async function myExecutor(options: Schema, context: ExecutorContext): Promise<{ success: boolean }> {
  // 1. Validate options
  validateOptions(options);

  // 2. Execute task
  const result = await executeTask(options, context);

  // 3. Return success status
  return { success: result.success };
}
```

### Utility Pattern

```typescript
// Pure functions with clear responsibilities
export function utilityFunction(input: Input): Output {
  // Single responsibility
  // Well-tested
  // Reusable across generators/executors
  return output;
}
```

## Code Organization Principles

1. **Single Responsibility**: Each file has one clear purpose
2. **Dependency Injection**: Dependencies passed as parameters
3. **Pure Functions**: Utilities are pure, side-effect free
4. **Type Safety**: Strict TypeScript, no `any` types
5. **Testability**: All code is unit testable
6. **Documentation**: JSDoc comments for public APIs

## Next Steps

For further information:

- [Development Setup](./development-setup.md) - Set up your environment
- [Release Process](./release-process.md) - Release procedures
- [Contributing Guidelines](../../CONTRIBUTING.md) - Contribution workflow
