# nx-astro

<!-- ALL-CONTRIBUTORS-BADGE:START - Do not remove or modify this section -->

[![All Contributors](https://img.shields.io/badge/all_contributors-1-orange.svg?style=flat-square)](#contributors)

<!-- ALL-CONTRIBUTORS-BADGE:END -->

[![CI](https://github.com/geekvetica/nx-astro/actions/workflows/ci.yml/badge.svg)](https://github.com/geekvetica/nx-astro/actions/workflows/ci.yml)
[![codecov](https://codecov.io/gh/geekvetica/nx-astro/branch/main/graph/badge.svg)](https://codecov.io/gh/geekvetica/nx-astro)
[![npm version](https://badge.fury.io/js/%40geekvetica%2Fnx-astro.svg)](https://www.npmjs.com/package/@geekvetica/nx-astro)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

An Nx plugin for [Astro](https://astro.build) that provides generators and executors for seamless integration of Astro applications in Nx monorepos.

**Documentation:** [nx-astro.geekveti.ca](https://nx-astro.geekveti.ca)

## Features

- **Init Generator**: Register the plugin in `nx.json` and install Astro
- **Application Generator**: Scaffold a new Astro application from the `minimal` template
- **Component Generator**: Add `.astro` components to an existing Astro project
- **Import Generator**: Import existing Astro projects into your Nx workspace
  - **Automatic `outDir` Configuration**: Imported projects are automatically configured to output builds to the correct Nx workspace location
  - **Smart Dependency Extraction**: All dependencies from source projects are merged into workspace root
  - **Keeps Your Source Layout**: Copies `src/`, `public/` and the Astro config as they are; `tsconfig.json` and `package.json` are replaced by generated files
- **Build Executor**: Build Astro sites with Nx caching
- **Dev Server Executor**: Run Astro dev server with hot reload
- **Preview Executor**: Preview production builds locally
- **Sync Executor**: Generate Astro TypeScript definitions
  - **Nx-Compliant Sync**: Works with Nx's `tsconfig.base.json` convention
  - **Conflict Prevention**: Metadata ensures Astro sync doesn't conflict with Nx TypeScript sync
- **Check Executor**: Type-check Astro components and pages
- **Test Executor**: Run Vitest tests (automatically configured when vitest is detected)
- **Full Nx Integration**: Leverage Nx's task caching, affected commands, and dependency graph (imports in `.astro` files are part of the graph)

## Installation

### New Workspace

Create a new Nx workspace, then add the plugin to it:

```bash
npx create-nx-workspace@latest my-workspace --preset=apps --pm=pnpm
cd my-workspace
pnpm add -Dw @geekvetica/nx-astro
pnpm exec nx g @geekvetica/nx-astro:init
```

### Existing Workspace

Add nx-astro to an existing Nx workspace, then run the `init` generator. It registers the plugin in `nx.json` and adds `astro` and `@astrojs/node` to your dev dependencies:

```bash
# npm
npm install --save-dev @geekvetica/nx-astro

# pnpm (at a workspace root, pnpm needs -w; plain -D fails there)
pnpm add -Dw @geekvetica/nx-astro

# yarn
yarn add -D @geekvetica/nx-astro

# bun
bun add -d @geekvetica/nx-astro

# then, with your package manager's runner (for example pnpm exec, or bunx)
pnpm exec nx g @geekvetica/nx-astro:init
```

`init` takes `--astroVersion` (`5`, `6`, `7` or `latest`, default `latest`) and `--skipPackageJson`.

## Usage

### Generate a New Astro Application

```bash
nx g @geekvetica/nx-astro:application my-app
```

Options:

- `--directory`: Directory where the app is placed, including the app folder (default: `apps/<name>`)
- `--tags`: Tags for the project (comma-separated)
- `--template`: Starter template. Only `minimal` (the default) is supported
- `--importExisting`: Register an existing Astro project that is already in the workspace instead of generating files (default: false)
- `--skipFormat`: Skip formatting the generated files (default: false)

`--astroVersion` is deprecated and has no effect. To pick the Astro major version, use `--astroVersion` on the `init` generator.

The generated app is a static site (`output: 'static'`). The generator does not install an adapter or a CSS framework, and it does not create a test setup. Add those with Astro's own tooling; see [Adapters](#adapters), [Styling](#styling) and [Testing](#testing).

### Generate a New Astro Component

```bash
nx g @geekvetica/nx-astro:component Button --project=my-app
```

Options:

- `--project`: The Astro project to add the component to (required)
- `--directory`: Directory inside `src/components` (for example `ui/buttons`)
- `--export`: Add an export for the component to `src/components/index.ts`
- `--skipFormat`: Skip formatting the generated files

### Import an Existing Astro Project

Import an existing standalone Astro project into your Nx workspace:

```bash
nx g @geekvetica/nx-astro:import --source=/path/to/astro-project --name=my-app
```

Options:

- `--source`: Path to the existing Astro project directory (required)
- `--name`: Name for the imported project in the workspace (default: the source folder name)
- `--directory`: Destination directory in the workspace (e.g., `apps/my-app`)
- `--tags`: Tags for the project (comma-separated)
- `--importPath`: TypeScript path alias for the project (default: `@<workspace-name>/<name>`)
- `--skipInstall`: Do not install dependencies after the import (default: false)
- `--skipFormat`: Skip formatting the generated files (default: false)

The import generator will:

- Copy the project files to the workspace, skipping `node_modules`, build output, lock files, `.env`, `.env.local` and `.env.<mode>.local` files and similar
- Add `outDir: '<offset>/dist/<project root>'` to `astro.config.mjs` when the file does not mention `outDir`. Other config files (`astro.config.ts`, `.js`) are not changed, so set `outDir` there yourself
- Create a `project.json` with `dev`, `build`, `preview`, `check` and `sync` targets
- Add Astro-specific metadata to the `sync` target to prevent TypeScript sync conflicts
- Replace the project's `tsconfig.json` with a generated one (plus a new `tsconfig.base.json`). Only the project's own `compilerOptions.paths`, merged with the workspace aliases, and its `astro/tsconfigs/*` preset are carried over (`astro/tsconfigs/base` when it had none); other options, such as a `strict` set by hand, are dropped, so re-add them
- Replace the project's `package.json` with a minimal one that lists only `astro` and `@astrojs/*` dependencies
- Add all of the source project's dependencies (optional ones are merged into `devDependencies`) to the workspace root `package.json`, except `workspace:`, `file:` and `link:` ones
- Add a path alias (see `--importPath`) to `tsconfig.base.json`, but only if that file exists. The alias points to `<project root>/src/index.ts`, which an Astro project usually does not have

The source project needs an Astro config file and a `package.json` that lists `astro`. The `test` target is not added by the import. The plugin infers it when `vitest` is in the workspace root or project `package.json`.

Example:

```bash
# Import a standalone Astro blog into apps/blog
nx g @geekvetica/nx-astro:import --source=../my-astro-blog --name=blog --directory=apps/blog

# After import, you can use the Nx targets
nx dev blog
nx build blog
nx test blog  # Only available if vitest is in package.json
```

### Run Development Server

```bash
nx dev my-app
```

Options:

- `--port`: Port number (default: `server.port` from `astro.config.*`, else 4321)
- `--host`: Host address
- `--open`: Open browser on startup

### Build for Production

```bash
nx build my-app
```

Options:

- `--outputPath`: Override the output directory (default: the `outDir` in `astro.config.mjs`, which generated and imported projects set to `dist/<project root>`)

### Preview Production Build

```bash
nx preview my-app
```

Options:

- `--port`: Port number (default: `server.port` from `astro.config.*`, else 4321)
- `--host`: Host address

### Sync Astro Dependencies

Generate TypeScript definitions for content collections and integrations:

```bash
nx run my-app:sync
```

The sync target is not cached, so it runs every time and always regenerates `.astro/`. (A `project.json` that sets `cache: true` on its sync target, as older plugin versions generated, keeps the old problem of a cache hit that restores nothing until you remove that setting.)

Use `nx run my-app:sync`, not `nx sync my-app`. `nx sync` is a built-in Nx command that runs Nx's own sync generators, so it does not run the project's `sync` target.

### Type Check

Run Astro's type checker:

```bash
nx check my-app
```

**Requirements:**

- The `@astrojs/check` package must be installed as a devDependency
- If missing, the executor will display an error with installation instructions
- The install command shown will match your package manager (bun, pnpm, yarn, or npm); at a pnpm workspace root it includes `-w`

**Manual installation**:

```bash
# Bun
bun add -d @astrojs/check

# pnpm (at a workspace root, use -Dw)
pnpm add -Dw @astrojs/check

# Yarn
yarn add -D @astrojs/check

# npm
npm install --save-dev @astrojs/check
```

**Auto-install option**:

You can enable automatic installation of `@astrojs/check` by adding the `autoInstall` option to your project configuration:

```json
{
  "targets": {
    "check": {
      "executor": "@geekvetica/nx-astro:check",
      "options": {
        "autoInstall": true
      }
    }
  }
}
```

When `autoInstall: true`, the plugin will automatically install `@astrojs/check` if it's missing, then proceed with type checking.

## Nx Compliance

### Output Directory Structure

The plugin ensures all Astro projects follow Nx workspace conventions for build output:

- **Workspace Standard**: All builds output to `{workspaceRoot}/dist/{projectRoot}`
- **Automatic Configuration**: The application generator sets `outDir` in the generated `astro.config.mjs`. The import generator adds it to `astro.config.mjs` only when the file has no `outDir`; for other config file names, set it yourself
- **Works at Any Depth**: Correctly handles nested projects (e.g., `apps/websites/marketing`)

**Example:**

- Project location: `apps/my-app/`
- Build output: `dist/apps/my-app/`
- Configuration: `outDir: '../../dist/apps/my-app'` (set by the generators as described above)

This ensures the `preview` executor can always find build artifacts and integrates seamlessly with Nx's caching system.

### TypeScript Configuration

nx-astro uses a **hybrid TypeScript configuration** approach that provides the best of both worlds: seamless integration with Nx's TypeScript tooling while maintaining full compatibility with Astro's requirements.

#### Hybrid Configuration Structure

Generated projects include two TypeScript configuration files. The examples show an app from the application generator:

```
project-root/
├── tsconfig.base.json   # Extends the workspace base and an Astro preset (strict in generated apps)
└── tsconfig.json        # Extends local base, adds Astro-specific configuration
```

**tsconfig.base.json** (Project-level base):

```json
{
  "extends": ["../../tsconfig.base.json", "astro/tsconfigs/strict"],
  "compilerOptions": {
    "jsx": "react-jsx",
    "jsxImportSource": "react"
  }
}
```

**tsconfig.json** (Project configuration):

```json
{
  "extends": "./tsconfig.base.json",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"],
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

Astro's preset comes last, so its module settings and `strict` win over the workspace's. A new app passes a plain `tsc -b` in the workspace root. `tsc` does not check the code inside `.astro` files, so keep running `nx check` as the full type check. When the workspace's own config sets `baseUrl`, the app sets `"baseUrl": "."` too, because TypeScript resolves `paths` against it; TypeScript 6 then reports the option as deprecated (`TS5101`) until you remove it from both.

The import generator writes the same two files, but the project keeps the `astro/tsconfigs/*` preset it had, or gets `astro/tsconfigs/base` when it had none. So an imported project passes `tsc -b` too when its own code has no type errors, and gets no stricter Astro preset than it had. The options and the TypeScript version of the workspace apply to it too.

When the application generator creates an app, it copies the workspace's path aliases into the app's own `tsconfig.json` `paths`, next to `@/*`. The import generator does the same and merges them with the project's own `paths` (including those it inherits through `extends`). The project's own alias wins, except that a workspace alias or `@/*` is kept when the project's own alias for the same name points outside the project folder. The app's `paths` replaces the workspace's `paths` instead of merging with it, so an alias for a library created later is not visible to the app until you add it to the app's `tsconfig.json` by hand. See [Sharing Code Between Apps](#how-do-i-share-components-between-astro-apps).

#### Benefits of Hybrid Configuration

- **Workspace Integration**: Inherits shared compiler options from the workspace base. Path aliases are copied, not inherited (see above)
- **Astro Compatibility**: Maintains all Astro-specific TypeScript settings
- **IDE Support**: Better TypeScript IntelliSense across the entire workspace
- **Nx Sync Compatible**: Works seamlessly with `@nx/js:typescript-sync` plugin
- **Out-of-the-box**: No manual configuration needed for new or imported projects

#### TypeScript Sync Behavior

Astro projects use **Astro sync** (`astro sync`) for content collection type generation, which is separate from and compatible with Nx's TypeScript project reference sync:

| Sync Type              | Purpose                                            | Command               | Output                       |
| ---------------------- | -------------------------------------------------- | --------------------- | ---------------------------- |
| **Astro Sync**         | Generate types for content collections and modules | `nx run my-app:sync`  | `.astro/types.d.ts`          |
| **Nx TypeScript Sync** | Update TypeScript project references               | `nx sync` (workspace) | `tsconfig.json` `references` |

**Conflict Prevention:**

The plugin adds metadata to sync targets to prevent `@nx/js:typescript-sync` from misinterpreting Astro projects:

```json
{
  "sync": {
    "executor": "@geekvetica/nx-astro:sync",
    "metadata": {
      "technologies": ["astro"],
      "description": "Generate TypeScript types for Astro Content Collections and modules (via astro sync)"
    }
  }
}
```

**Root Configuration:**

The plugin automatically creates and maintains a root `tsconfig.json` file when generating or importing projects. An app registered with `--importExisting` gets a reference only when it has its own `tsconfig.json`:

```json
{
  "extends": "./tsconfig.base.json",
  "files": [],
  "include": [],
  "references": [{ "path": "./apps/my-astro-app" }, { "path": "./libs/my-library" }]
}
```

This enables Nx's TypeScript sync to work correctly across your entire workspace.

## Monorepo Compatibility

The nx-astro plugin automatically solves a critical compatibility issue that occurs when running Astro projects in Nx monorepos.

### The Problem

When Astro projects run in monorepo environments, Astro's built-in heuristics fail to detect `@astrojs/*` integration packages (like `@astrojs/react`, `@astrojs/sitemap`, etc.). This happens because Astro looks for these packages in the project's own `package.json`, but in monorepos, dependencies are typically hoisted to the workspace root.

This causes build failures with the error:

```
Only URLs with a scheme in: file, data, and node are supported by the default module loader.
Received protocol 'astro:'
```

### The Solution

The nx-astro plugin provides **automatic, zero-configuration dependency management** through two complementary features:

#### 1. Auto-Generate Minimal package.json on Import

When you import an Astro project using the import generator, nx-astro automatically:

- Creates a minimal `package.json` in the project directory
- Extracts `astro` and all `@astrojs/*` dependencies from your source project
- Includes only the dependencies Astro needs to detect integrations
- Sets proper module configuration (`"type": "module"`)

**Example:**

```bash
nx g @geekvetica/nx-astro:import --source=../my-astro-app --name=my-app
```

Generated `apps/my-app/package.json`:

```json
{
  "name": "my-app",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "dependencies": {
    "astro": "^5.0.0",
    "@astrojs/react": "^3.0.0"
  }
}
```

#### 2. Auto-Sync Dependencies Before Every Build

Before each build, nx-astro automatically:

- Syncs `astro` and all `@astrojs/*` dependencies from the workspace root to the project `package.json`
- Ensures the project has the versions from the workspace root
- Preserves all other dependencies in the project
- Only writes to disk when changes are detected (performance optimized)

This happens completely transparently - you don't need to configure anything.

**Example workflow:**

```bash
# Update @astrojs/react in workspace root
bun add @astrojs/react@latest

# Build automatically syncs the new version
nx build my-app
# Logs: "Synced 2 Astro-related dependencies to apps/my-app/package.json"
```

### Benefits

- **Zero Manual Maintenance**: Dependencies sync automatically - no manual updates needed
- **Always in Sync**: Every build uses the latest workspace dependencies
- **Works with Nx Release**: When you update dependencies for release, builds automatically pick up changes
- **Performance Optimized**: Sync only writes to disk when something changed
- **No Build Errors**: Eliminates the "astro:" protocol error completely

### Technical Details

The sync operation:

- Runs at the start of the build executor (only `build`, not `dev` or `sync`)
- Extracts `astro` and `@astrojs/*` deps from both `dependencies` and `devDependencies` in workspace root
- Merges them into project's `dependencies` section
- Skips sync with helpful warning if project `package.json` doesn't exist

### Important Note for Existing Projects

**Critical**: The `package.json` file must exist BEFORE Nx processes the project graph. This is an Nx limitation - dependencies cannot be created during build execution.

**For new projects**: This is handled automatically by the import generator.

**For existing projects** (imported before this feature): You must create `package.json` manually:

1. Create `apps/your-app/package.json`:

```json
{
  "name": "your-app",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "dependencies": {}
}
```

2. Run your first build to populate dependencies automatically

### Verification

To verify the sync is working:

```bash
# Run a build and check the logs
nx build my-app

# You should see:
# "Synced X Astro-related dependencies to apps/my-app/package.json"
# or
# "Astro-related dependencies already in sync for apps/my-app/package.json"
```

### Learn More

For comprehensive documentation including troubleshooting, technical details, and real-world examples, see the **[Monorepo Compatibility Guide](./docs/MONOREPO-COMPATIBILITY.md)**.

## Nx Integration

### Affected Commands

Only build/test projects affected by your changes:

```bash
# Build only affected projects
nx affected -t build

# Test only affected projects
nx affected -t test

# Run multiple targets
nx affected -t lint test build
```

### Task Caching

Nx caches task results. A repeat run with unchanged inputs is restored from the cache:

```bash
# First run - executes
nx build my-app

# Second run - restored from the cache
nx build my-app
```

### Dependency Graph

Visualize your workspace structure:

```bash
nx graph
```

The plugin reads imports in `.astro` files (frontmatter and processed scripts, not `is:inline` scripts), so a library imported only from `.astro` files shows up in the graph and `nx affected` includes the apps that use it.

### Run Multiple Projects

```bash
# Run target for all projects
nx run-many -t build --all

# Run for specific projects
nx run-many -t build --projects=app1,app2

# Parallel execution
nx run-many -t test --all --parallel=3
```

## Project Structure

Generated Astro applications follow this structure:

```
apps/my-app/
├── src/
│   ├── components/
│   ├── layouts/
│   ├── pages/
│   │   └── index.astro
│   └── env.d.ts
├── public/
├── astro.config.mjs
├── tsconfig.base.json
├── tsconfig.json
├── project.json
└── package.json
```

## Configuration

### project.json

Generated and imported projects get a `project.json` with `dev`, `build`, `preview`, `check` and `sync` targets. The plugin also infers these targets (plus `test` when Vitest is installed) from `astro.config.{mjs,js,ts}`. A trimmed example:

```json
{
  "name": "my-app",
  "targets": {
    "build": {
      "executor": "@geekvetica/nx-astro:build",
      "options": {}
    },
    "dev": {
      "executor": "@geekvetica/nx-astro:dev",
      "options": {
        "port": 4321
      }
    },
    "sync": {
      "executor": "@geekvetica/nx-astro:sync"
    },
    "check": {
      "executor": "@geekvetica/nx-astro:check"
    }
  }
}
```

Options go in `options`, for example `"port": 4321` on `dev`. The generator itself writes empty `options`.

### astro.config.mjs

Standard Astro configuration file:

```javascript
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Your Astro configuration
});
```

## Adapters

The application generator creates a static site and has no adapter option. For server-side rendering, install an adapter in your workspace and set `output` and `adapter` in the app's `astro.config.mjs`, as described in [Astro's deployment guides](https://docs.astro.build/en/guides/on-demand-rendering/). The `init` generator already adds `@astrojs/node` to your dev dependencies.

## Styling

The generator does not set up a CSS framework. Add Tailwind, Sass or another tool by following its Astro guide and installing the packages in your workspace.

## Testing

The plugin infers a `test` target for an Astro project when `vitest` is installed in the project or the workspace root. The generators do not install Vitest or create tests.

```bash
nx test my-app
```

There is no E2E generator or executor in this plugin.

## CI/CD

### GitHub Actions

See our [CI/CD setup guide](./docs/ci-cd-setup.md) for detailed instructions.

Example workflow:

```yaml
name: CI

on: [push, pull_request]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: 'pnpm'
      - run: pnpm install --frozen-lockfile
      - run: pnpm nx affected -t lint test build --base=origin/main
```

### For Projects Using nx-astro

If you're setting up CI for a project that uses nx-astro, see our [consuming project CI guide](./docs/consuming-project-ci.md).

## Documentation

- **[Troubleshooting Guide](./TROUBLESHOOTING.md)** - Solutions for common issues and migration guide
- [CI/CD Setup Guide](./docs/ci-cd-setup.md) - Set up continuous integration and deployment
- [Consuming Project CI Guide](./docs/consuming-project-ci.md) - CI/CD for projects using nx-astro
- [Example CI Workflow](./docs/ci-examples/astro-project-ci.yml) - Complete GitHub Actions example
- [Architecture Documentation](./docs/architecture.md) - Plugin architecture and design decisions

## Examples

### Create an Application

```bash
nx g @geekvetica/nx-astro:application blog --directory=apps/blog --tags=web,content
```

### Import an Existing Astro Project

```bash
# Import your standalone Astro portfolio site
nx g @geekvetica/nx-astro:import --source=$HOME/projects/my-portfolio --name=portfolio --directory=apps/portfolio --tags=web,public

# Build and preview the imported project
nx build portfolio
nx preview portfolio
```

## Contributing

Contributions are welcome! Please read our [Contributing Guide](./CONTRIBUTING.md) for details.

### Development

```bash
# Clone the repository
git clone https://github.com/geekvetica/nx-astro.git
cd nx-astro

# Install dependencies
pnpm install

# Build the plugin
nx build nx-astro

# Run tests
nx test nx-astro

# Run E2E tests
nx e2e nx-astro-e2e
```

## Release Process

Releases are created locally with Nx Release and published by GitHub Actions. See [RELEASING.md](./RELEASING.md) for the full flow.

1. On an up-to-date, clean `main`, run `pnpm exec nx release <patch|minor|major> --skip-publish` (bumps the version, writes `CHANGELOG.md`, commits and tags; nothing is pushed)
2. Push the commit and tag: `git push --follow-tags`
3. The release workflow verifies the tag, runs lint and tests, stages the version on npm and creates the GitHub release
4. A maintainer approves the staged version on npmjs.com with 2FA

## Compatibility

| nx-astro | Nx               | Astro         | Node.js          | Package Managers     |
| -------- | ---------------- | ------------- | ---------------- | -------------------- |
| ^1.0.0   | ^21.0.0          | ^5.0.0        | ^18.0.0, ^20.0.0 | bun, pnpm, yarn, npm |
| ^2.0.0   | >=21.0.0         | 5.x, 6.x, 7.x | >=22.12.0        | bun, pnpm, yarn, npm |
| ^3.0.0   | 22.x, 23.x       | 5.x, 6.x, 7.x | >=22.12.0        | bun, pnpm, yarn, npm |
| ^3.1.0   | 22.x, 23.x, 24.x | 5.x, 6.x, 7.x | >=22.12.0        | bun, pnpm, yarn, npm |

**Note**: Version 1.0.4+ includes automatic package manager detection for seamless command execution in monorepo environments.

## Requirements

- Node.js 22.12.0 or later (22.23.4 or later for Astro 7.4.7 and newer)
- Nx 22.x, 23.x, or 24.x
- Astro 5.x, 6.x, or 7.x
- Package manager: bun, pnpm, yarn, or npm

On Nx 22 or 23, declare `@nx/devkit` and `@nx/js` in your workspace at the same version as `nx`. Otherwise a fresh pnpm install may resolve them to Nx 24, next to your older `nx`.

## Package Manager Support

The nx-astro plugin automatically detects your package manager and ensures all Astro CLI commands execute correctly in monorepo environments. This eliminates common PATH-related issues when running commands like `astro build` or `astro check`.

### Automatic Detection

The executors detect your package manager by checking (in order):

1. **Lock files** in the workspace root:
   - `bun.lockb` → Bun
   - `pnpm-lock.yaml` → pnpm
   - `yarn.lock` → Yarn
2. **`packageManager` field** in `package.json`
3. **`bun.lock`** (Bun's text lockfile) → Bun; it is checked last, so a repository that resolved to another package manager before is not affected
4. **npm**, if none of these is found (`package-lock.json` is not checked)

### Command Execution

All executors automatically use the appropriate package manager prefix:

| Package Manager | Command Example         |
| --------------- | ----------------------- |
| Bun             | `bunx astro build`      |
| pnpm            | `pnpm exec astro build` |
| Yarn            | `yarn astro build`      |
| npm             | `npx astro build`       |

The same pattern applies to all executors:

- **build**: `{pm} astro build`
- **dev**: `{pm} astro dev`
- **preview**: `{pm} astro preview`
- **check**: `{pm} astro check`
- **sync**: `{pm} astro sync`
- **test**: `{pm} vitest` (when Vitest is configured)

### Benefits

- **No configuration needed**: Works automatically based on your project setup
- **Monorepo-friendly**: Resolves PATH issues in monorepo environments where `node_modules/.bin` isn't in the system PATH
- **Consistent behavior**: All team members use the same package manager regardless of their local setup
- **Error prevention**: Eliminates "command not found" errors when running Astro commands

### Example

When you run:

```bash
nx build my-app
```

The plugin automatically executes the appropriate command:

```bash
# If using Bun
bunx astro build

# If using pnpm
pnpm exec astro build

# If using Yarn
yarn astro build

# If using npm
npx astro build
```

No additional configuration or environment setup is required.

## FAQ

### Why use Nx with Astro?

Nx provides powerful monorepo capabilities:

- **Smart rebuilds**: Only rebuild what changed
- **Task caching**: Instant re-runs of previous tasks
- **Code sharing**: Share components across multiple Astro apps
- **Dependency graph**: Visualize project relationships
- **Affected commands**: Test/build only what's affected by changes

### Can I use Astro integrations?

Yes! All Astro integrations work normally. Install them in your project and configure in `astro.config.mjs`.

### Does this support SSR?

Yes. The generators create static sites, so add an adapter yourself: install it and set `output` and `adapter` in `astro.config.mjs`. See [Adapters](#adapters).

### Can I migrate existing Astro projects?

Yes! Use the import generator to bring existing Astro projects into your Nx workspace:

```bash
nx g @geekvetica/nx-astro:import --source=/path/to/your/astro-project --name=my-app --directory=apps/my-app
```

This will:

- Copy your project into the workspace (without `node_modules`, build output, lock files and `.env`, `.env.local` and `.env.<mode>.local` files; `.env.production` and the like are copied)
- Set up Nx targets automatically
- Replace the project's `tsconfig.json` and `package.json` with generated ones (see the import notes above)
- Enable Nx caching and task orchestration

For an Astro project that is already inside the workspace folders, run the application generator with `--importExisting` and the project's directory. It checks for an Astro config and registers the project without copying files.

### How do I share components between Astro apps?

Put the shared code in a library and import it through a TypeScript path alias. The plugin has no library generator, so create the library with an Nx one. This needs `@nx/js`:

```bash
pnpm exec nx g @nx/js:library libs/shared-components --bundler=none
```

Give the path including `libs/`: without it, `@nx/js:library shared-components` creates the library in a `shared-components/` folder at the workspace root. The generator adds an alias (for example `@my-workspace/shared-components`) to the workspace `tsconfig.base.json`.

Export your component from the library's `src/index.ts`:

```ts
export { default as Button } from './lib/Button.astro';
```

Then import it in an app page:

```astro
---
import { Button } from '@my-workspace/shared-components';
---

<Button>Click me</Button>
```

Two things to know:

- **Nx graph and `nx affected`**: the plugin finds imports in `.astro` files (the frontmatter and scripts Astro processes, including `import('literal')` in markup, but not `is:inline` scripts). A library imported only from `.astro` files is therefore in the graph, and `nx affected` includes the apps that use it. You do not need `implicitDependencies` for this. Limits: imports in `.mdx` files are not followed, and `<script src="...">` files are not read. After you change the aliases in a project's own `tsconfig.json`, run `nx reset` so the graph is rebuilt.
- **Path aliases**: the application generator copies the workspace's path aliases into the app's `tsconfig.json` when it generates the app. The app's `paths` replaces the workspace's `paths`, so an alias for a library you create later is not available in the app. Add it to the app's `tsconfig.json` by hand:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@my-workspace/shared-components": ["../../libs/shared-components/src/index.ts"]
    }
  }
}
```

Adjust the relative path to your app's depth.

## Troubleshooting

For detailed troubleshooting information, see the **[Troubleshooting Guide](./TROUBLESHOOTING.md)**.

### Common Issues

#### Preview can't find build output

**Symptoms:** `nx preview my-app` fails with "Cannot find build output" or shows blank page.

**Solution (v1.0.6+):** Automatic for new imports! For existing projects, add `outDir` to `astro.config.mjs`:

```javascript
export default defineConfig({
  outDir: '../../dist/apps/my-app', // Adjust for your project depth
  // ... rest of config
});
```

See [Troubleshooting Guide - Preview Issues](./TROUBLESHOOTING.md#preview-command-cant-find-build-output) for details.

#### TypeScript sync errors

**Symptoms:** `nx sync` fails with "Missing root tsconfig.json".

**Solution:** Add to workspace `nx.json`:

```json
{
  "sync": {
    "disabledTaskSyncGenerators": ["@nx/js:typescript-sync"]
  }
}
```

See [Troubleshooting Guide - TypeScript Sync](./TROUBLESHOOTING.md#typescript-sync-errors) for details.

#### Commands fail with "astro: command not found"

**Solution:** This was fixed in v1.0.4 with automatic package manager detection. If still experiencing issues:

1. Verify Astro is installed: `cat package.json | grep astro`
2. Ensure dependencies are up to date: `bun install` (or npm/pnpm/yarn)
3. Check your lock file exists in workspace root

See [Troubleshooting Guide - Command Not Found](./TROUBLESHOOTING.md#commands-fail-with-astro-command-not-found) for details.

#### Type checking fails

**Solution:** Install `@astrojs/check`:

```bash
bun add -d @astrojs/check
```

Or enable auto-install in `project.json`. See [Type Check](#type-check) section above.

#### More Help

See the complete **[Troubleshooting Guide](./TROUBLESHOOTING.md)** for:

- Migration from older versions
- Vitest test issues
- Getting more help

## Support

- [GitHub Issues](https://github.com/geekvetica/nx-astro/issues) - Bug reports and feature requests
- [GitHub Discussions](https://github.com/geekvetica/nx-astro/discussions) - Questions and discussions
- [Nx Discord](https://go.nx.dev/community) - Community support
- [Astro Discord](https://astro.build/chat) - Astro-specific questions

## License

MIT License - see [LICENSE](./LICENSE) for details.

## Credits

Built with:

- [Nx](https://nx.dev) - Smart monorepos for modern applications
- [Astro](https://astro.build) - The web framework for content-driven websites

## Acknowledgments

Special thanks to:

- The Nx team for the amazing developer tools
- The Astro team for the incredible web framework
- All contributors who help improve this plugin

## Contributors

<!-- ALL-CONTRIBUTORS-LIST:START - Do not remove or modify this section -->
<!-- prettier-ignore-start -->
<!-- markdownlint-disable -->
<table>
  <tbody>
    <tr>
      <td align="center" valign="top" width="14.28%"><a href="https://github.com/pwojciechowski"><img src="https://avatars.githubusercontent.com/u/886488?v=4?s=100" width="100px;" alt="Paweł Wojciechowski"/><br /><sub><b>Paweł Wojciechowski</b></sub></a><br /><a href="https://github.com/pwojciechowski/nx-astro/commits?author=pwojciechowski" title="Code">💻</a> <a href="https://github.com/pwojciechowski/nx-astro/commits?author=pwojciechowski" title="Documentation">📖</a> <a href="#infra-pwojciechowski" title="Infrastructure (Hosting, Build-Tools, etc)">🚇</a> <a href="#maintenance-pwojciechowski" title="Maintenance">🚧</a></td>
    </tr>
  </tbody>
</table>

<!-- markdownlint-restore -->
<!-- prettier-ignore-end -->

<!-- ALL-CONTRIBUTORS-LIST:END -->

We welcome contributions of all kinds — code, documentation, testing, design, ideas, and more!

**Want to be added?** Comment on any issue or PR with:

```
@all-contributors please add @YOUR_USERNAME for <contribution-type>
```

See [all contribution types](https://allcontributors.org/docs/en/emoji-key).

---

Made with ❤️ by Geekvetica Paweł Wojciechowski
