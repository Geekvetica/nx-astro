# Executors

Executors in the nx-astro plugin run tasks for your Astro projects. They wrap Astro CLI commands with Nx integration for caching, task orchestration, and consistent execution across your monorepo.

## Overview

The nx-astro plugin provides six executors:

- **dev** - Run the development server with hot module replacement
- **build** - Build the project for production deployment
- **preview** - Preview a production build locally
- **check** - Run TypeScript type checking and diagnostics
- **test** - Run Vitest tests
- **sync** - Generate TypeScript types for content collections

All executors are automatically configured through task inference when the plugin detects an `astro.config.mjs`, `.js` or `.ts` file in your project.

---

## Shell Quoting and `additionalArgs`

Paths and option values the executors add themselves (for example a project path with spaces) are quoted for the shell, so paths with spaces work. The `build`, `check`, `sync` and `test` executors in run mode append `additionalArgs` to the command verbatim, so the shell splits them: `"additionalArgs": ["--site https://example.com"]` becomes two arguments. Quote values yourself if they contain spaces or shell characters. The `dev` and `preview` executors, and watch mode, pass each entry to the child process as a separate argument.

---

## Dev Executor

The dev executor runs the Astro development server with Hot Module Replacement (HMR) for rapid development.

### Purpose

Use the dev executor to:

- Start a local development server
- Enable hot module replacement for instant updates
- Preview your site during development
- Test changes in real-time

### Usage

```bash
# Run with default settings
nx dev my-app

# Run on a specific port
nx dev my-app --port=3000

# Run with verbose output
nx dev my-app --verbose
```

### Options

| Option           | Type                | Default       | Description                                                                                               |
| ---------------- | ------------------- | ------------- | --------------------------------------------------------------------------------------------------------- |
| `port`           | `number`            | -             | Development server port. When omitted, Astro uses `server.port` from `astro.config.*`, else 4321          |
| `host`           | `string \| boolean` | `"localhost"` | Host address to bind the server to. Use `true` to expose to network, or specify an IP address             |
| `open`           | `string \| boolean` | `false`       | Open browser on server start. Use `true` to open default browser, or specify a path                       |
| `root`           | `string`            | project root  | Project root path (usually provided by Nx automatically)                                                  |
| `config`         | `string`            | -             | Path to Astro config file. When omitted, Astro finds `astro.config.*` itself and `--config` is not passed |
| `site`           | `string`            | -             | Site URL for absolute URLs in development                                                                 |
| `base`           | `string`            | -             | Base path for deployment (useful for testing subdirectory deployments)                                    |
| `verbose`        | `boolean`           | `false`       | Enable verbose output for debugging                                                                       |
| `additionalArgs` | `string[]`          | -             | Additional CLI arguments to pass directly to Astro                                                        |

### Examples

#### Basic Development Server

```bash
# Start the dev server (port from server.port in astro.config.*, else 4321)
nx dev my-app
```

Access your site at `http://localhost:4321` unless `server.port` is set in `astro.config.*`

#### Custom Port

```bash
# Use a different port
nx dev my-app --port=3000

# Avoid port conflicts in monorepo
nx dev marketing-site --port=4321
nx dev blog --port=4322
nx dev docs --port=4323
```

#### Network Access

```bash
# Expose to network (accessible from other devices)
nx dev my-app --host=true

# Bind to specific IP
nx dev my-app --host=192.168.1.100
```

#### Auto-Open Browser

```bash
# Open default browser automatically
nx dev my-app --open

# Open to specific path
nx dev my-app --open=/blog
```

#### Development with Base Path

```bash
# Test subdirectory deployment
nx dev my-app --base=/subpath

# Access at http://localhost:4321/subpath
```

#### Verbose Mode

```bash
# Enable verbose logging for debugging
nx dev my-app --verbose
```

#### Custom Configuration

```bash
# Use alternative config file
nx dev my-app --config=astro.config.production.mjs

# Pass additional Astro CLI arguments
nx dev my-app --additionalArgs="--verbose"
```

### Running Multiple Dev Servers

In a monorepo, you can run multiple dev servers simultaneously:

```bash
# Start multiple servers in parallel
nx run-many --target=dev --projects=marketing,blog,docs --parallel=3
```

Each project should use a different port to avoid conflicts.

### HMR (Hot Module Replacement)

The dev server includes HMR by default:

- Changes to `.astro` files reload instantly
- Changes to imported components update without full page reload
- CSS changes apply immediately
- TypeScript errors appear in the browser and terminal

### Stopping the Dev Server

Press `Ctrl+C` or `Cmd+C` to stop the development server.

---

## Build Executor

The build executor compiles your Astro project for production deployment, generating optimized static files or server bundles.

### Purpose

Use the build executor to:

- Create production-ready builds
- Generate optimized static files
- Build SSR applications
- Prepare for deployment

### Usage

```bash
# Build with default settings
nx build my-app

# Build with custom output path (relative to the project folder)
nx build my-app --outputPath=../../dist/production/my-app

# Build with verbose output
nx build my-app --verbose
```

### Options

| Option                                | Type       | Default      | Description                                                                                                                                                                                                                                                                   |
| ------------------------------------- | ---------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `outputPath`                          | `string`   | from config  | Passed to Astro as `--outDir` together with `--root` set to the project, so a relative path is relative to the project folder, not the workspace root. By default the `outDir` in `astro.config.*` applies (the generators set `../../dist/<project root>`)                   |
| `mode`                                | `string`   | -            | Astro environment mode passed as `--mode` (for example `production` or `staging`; it selects `.env.[mode]` files and `import.meta.env.MODE`). It does not choose static or server output; set `output` in `astro.config.*` for that. `static` and `server` are still accepted |
| `root`                                | `string`   | project root | Project root path (provided by Nx automatically)                                                                                                                                                                                                                              |
| `config`                              | `string`   | -            | Path to Astro config file. When omitted, Astro finds `astro.config.*` itself and `--config` is not passed                                                                                                                                                                     |
| `site`                                | `string`   | -            | Site URL for absolute URLs in production                                                                                                                                                                                                                                      |
| `base`                                | `string`   | -            | Base path for deployment (e.g., `/blog` for subdirectory deployments)                                                                                                                                                                                                         |
| `sourcemap`                           | `boolean`  | -            | Deprecated: has no effect and is not passed to Astro. Set `vite.build.sourcemap` in `astro.config.*` instead                                                                                                                                                                  |
| `clean`                               | `boolean`  | -            | Deprecated: has no effect and is not passed to Astro, which always empties `outDir` before building                                                                                                                                                                           |
| `verbose`                             | `boolean`  | `false`      | Enable verbose output for debugging                                                                                                                                                                                                                                           |
| `additionalArgs`                      | `string[]` | -            | Additional CLI arguments to pass to Astro                                                                                                                                                                                                                                     |
| `generatePackageJson`                 | `boolean`  | `false`      | Generate `package.json` and lockfile in `outputPath` (or `<project>/dist` when unset). It ignores `outDir` from `astro.config.*`, so set `outputPath` to the same directory as `outDir`                                                                                       |
| `includeDevDependenciesInPackageJson` | `boolean`  | `false`      | Include `devDependencies` in the generated `package.json`                                                                                                                                                                                                                     |
| `skipOverrides`                       | `boolean`  | `false`      | Omit `overrides` from the generated `package.json`                                                                                                                                                                                                                            |
| `skipPackageManager`                  | `boolean`  | `false`      | Omit `packageManager` from the generated `package.json`                                                                                                                                                                                                                       |

### Build Output

The build executor generates different outputs based on your project configuration:

#### Static Site (SSG)

```
dist/apps/my-app/
├── _astro/              # Hashed assets (CSS, JS)
│   ├── index.abc123.css
│   └── index.xyz789.js
├── index.html           # Built HTML pages
├── about/
│   └── index.html
└── favicon.svg
```

#### Server (SSR)

```
dist/apps/my-app/
├── client/              # Client-side assets
│   └── _astro/
└── server/              # Server bundle
    └── entry.mjs
```

The server layout needs an adapter (for example `@astrojs/node`) and `output: 'server'` in `astro.config.*`. Keep the `outDir` of the generated config so the output stays under `dist/apps/my-app`.

### Examples

#### Basic Production Build

```bash
# Build for production
nx build my-app

# View output
ls dist/apps/my-app
```

#### Build with Custom Output

```bash
# Output folder relative to the project (apps/my-app)
nx build my-app --outputPath=../../dist/production/my-app

# Without the leading ../.., this builds into apps/my-app/build
nx build my-app --outputPath=build
```

#### Build with Base Path

```bash
# For subdirectory deployment (e.g., GitHub Pages project site)
nx build my-app --base=/my-app

# URLs in HTML will be prefixed with /my-app
```

#### Build with Site URL

```bash
# Set site URL for absolute URLs
nx build my-app --site=https://example.com

# Useful for canonical URLs, sitemaps, RSS feeds
```

#### Source Maps

The `sourcemap` and `clean` options of the build executor are deprecated and have no effect. To get source maps, set them in `astro.config.*`:

```javascript
export default defineConfig({
  vite: { build: { sourcemap: true } },
});
```

#### Verbose Build

```bash
# See detailed build output
nx build my-app --verbose

# Useful for debugging build issues
```

### Build Caching

The build executor leverages Nx's computation caching:

```bash
# First build - full compilation
nx build my-app

# Second build (no changes) - cached result
nx build my-app
# Nx read the output from the cache instead of running the command
```

Cache is invalidated when:

- Source files change
- Dependencies change
- Configuration changes
- Astro version changes

### Building Multiple Projects

```bash
# Build all projects
nx run-many --target=build --all

# Build specific projects
nx run-many --target=build --projects=marketing,blog

# Build affected projects (based on git changes)
nx affected --target=build
```

### Build with Dependencies

```bash
# The inferred build target depends on ^build, so Nx builds the projects
# my-app depends on first, in topological order
nx build my-app

# If my-app depends on shared-components, both will build
```

### CI/CD Integration

The build executor integrates seamlessly with CI/CD:

```yaml
# GitHub Actions example
- name: Build applications
  run: nx affected --target=build --base=origin/main
```

See the [CI/CD Setup Guide](./ci-cd-setup.md) for complete configuration.

---

## Preview Executor

The preview executor serves your production build locally for testing before deployment.

### Purpose

Use the preview executor to:

- Test production builds locally
- Verify SSR functionality
- Check for production-only issues
- Preview before deploying

### Usage

```bash
# Preview after building
nx build my-app
nx preview my-app

# Or chain commands
nx build my-app && nx preview my-app
```

### Options

| Option           | Type                | Default       | Description                                                                                               |
| ---------------- | ------------------- | ------------- | --------------------------------------------------------------------------------------------------------- |
| `port`           | `number`            | -             | Preview server port. When omitted, Astro uses `server.port` from `astro.config.*`, else 4321              |
| `host`           | `string \| boolean` | `"localhost"` | Host address to bind the server to                                                                        |
| `root`           | `string`            | project root  | Project root path (provided by Nx)                                                                        |
| `config`         | `string`            | -             | Path to Astro config file. When omitted, Astro finds `astro.config.*` itself and `--config` is not passed |
| `outputPath`     | `string`            | from config   | Output directory to serve                                                                                 |
| `site`           | `string`            | -             | Site URL for absolute URLs                                                                                |
| `base`           | `string`            | -             | Base path for deployment                                                                                  |
| `open`           | `string \| boolean` | `false`       | Open browser on server start                                                                              |
| `verbose`        | `boolean`           | `false`       | Enable verbose output                                                                                     |
| `additionalArgs` | `string[]`          | -             | Additional CLI arguments to pass to Astro                                                                 |

### Examples

#### Basic Preview

```bash
# Build and preview
nx build my-app
nx preview my-app
```

Access at `http://localhost:4321`

#### Custom Port

```bash
# Use different port
nx preview my-app --port=3000
```

#### Network Access

```bash
# Share preview on network
nx preview my-app --host=true

# Access from other devices on same network
```

#### Auto-Open Browser

```bash
# Open browser automatically
nx preview my-app --open
```

#### Preview with Base Path

```bash
# Preview subdirectory deployment
# Put the base in astro.config.* (base: '/subpath'): it is baked into the
# build, and `nx preview` (which builds first without --base) would not match
nx build my-app
nx preview my-app

# Access at http://localhost:4321/subpath
```

### Preview vs Dev

Key differences between preview and dev executors:

| Feature  | Dev              | Preview                     |
| -------- | ---------------- | --------------------------- |
| Build    | No compilation   | Requires build first        |
| Speed    | Fast startup     | Slower (serves built files) |
| HMR      | Yes              | No                          |
| Accuracy | Development mode | Production-like             |
| Use Case | Development      | Pre-deployment testing      |

### Common Workflow

```bash
# 1. Build for production
nx build my-app

# 2. Preview the build
nx preview my-app

# 3. Test in browser
# Open http://localhost:4321

# 4. If issues found, fix and rebuild
nx build my-app

# 5. Preview again
nx preview my-app
```

---

## Check Executor

The check executor runs Astro's type checking and diagnostics to catch TypeScript errors and type issues.

### Purpose

Use the check executor to:

- Validate TypeScript types in `.astro` files
- Check for type errors before build
- Run type checking in CI/CD
- Enable watch mode for continuous checking

### Usage

```bash
# Run type checking
nx check my-app

# Run in watch mode
nx check my-app --watch

# Run with verbose output
nx check my-app --verbose
```

### Options

| Option           | Type       | Default      | Description                                                                                               |
| ---------------- | ---------- | ------------ | --------------------------------------------------------------------------------------------------------- |
| `watch`          | `boolean`  | `false`      | Run in watch mode for continuous checking                                                                 |
| `tsconfig`       | `string`   | -            | Path to TypeScript config file                                                                            |
| `root`           | `string`   | project root | Project root path (provided by Nx)                                                                        |
| `config`         | `string`   | -            | Path to Astro config file. When omitted, Astro finds `astro.config.*` itself and `--config` is not passed |
| `verbose`        | `boolean`  | `false`      | Enable verbose output                                                                                     |
| `additionalArgs` | `string[]` | -            | Additional CLI arguments to pass to Astro                                                                 |
| `autoInstall`    | `boolean`  | `false`      | Install `@astrojs/check` automatically if it is missing                                                   |

### Examples

#### Basic Type Checking

```bash
# Check for type errors
nx check my-app

# Output shows any type errors found
```

The errors are `astro check`'s own report, with file, line and message.

#### Watch Mode

```bash
# Continuous type checking
nx check my-app --watch

# Watches for file changes and re-checks automatically
```

Useful during development to catch type errors as you code.

#### Custom TypeScript Config

```bash
# Use alternative tsconfig
nx check my-app --tsconfig=tsconfig.strict.json
```

#### Verbose Mode

```bash
# See detailed checking information
nx check my-app --verbose
```

### Integration with Development Workflow

```bash
# Check before building
nx check my-app && nx build my-app

# Or using Nx task dependencies (automatic)
# In project.json:
{
  "targets": {
    "build": {
      "dependsOn": ["check"]
    }
  }
}

# Now build automatically runs check first
nx build my-app
```

### CI/CD Integration

Type checking is essential in CI/CD pipelines:

```yaml
# GitHub Actions example
- name: Type check all projects
  run: nx run-many --target=check --all

# Check only affected projects
- name: Type check affected
  run: nx affected --target=check
```

### Caching

The check executor benefits from Nx caching:

```bash
# First run - performs type checking
nx check my-app

# Second run (no changes) - cached
nx check my-app
# Nx read the output from the cache
```

---

## Test Executor

The test executor runs Vitest tests for your Astro project, enabling unit and integration testing of components and utilities.

### Purpose

Use the test executor to:

- Run unit tests for components
- Test utility functions
- Generate coverage reports
- Enable watch mode for TDD workflow

### Usage

```bash
# Run tests
nx test my-app

# Run in watch mode
nx test my-app --watch

# Run with coverage
nx test my-app --coverage
```

### Options

| Option            | Type       | Default      | Description                                                                |
| ----------------- | ---------- | ------------ | -------------------------------------------------------------------------- |
| `testPathPattern` | `string`   | -            | File filter passed to Vitest as a positional argument (substring match)    |
| `watch`           | `boolean`  | `false`      | Watch mode for continuous testing                                          |
| `coverage`        | `boolean`  | `false`      | Generate coverage reports                                                  |
| `ci`              | `boolean`  | `false`      | Run once without watching; nothing extra is passed to Vitest               |
| `root`            | `string`   | project root | Project root path (provided by Nx)                                         |
| `config`          | `string`   | -            | Path to Vitest config file                                                 |
| `reporter`        | `string`   | -            | Reporter to use (for example `'default'`, `'verbose'`, `'json'`)           |
| `run`             | `boolean`  | -            | Deprecated; has no effect (run mode is the default and `watch` still wins) |
| `verbose`         | `boolean`  | `false`      | Verbose output                                                             |
| `additionalArgs`  | `string[]` | -            | Additional CLI arguments to pass to Vitest                                 |

### Examples

#### Run All Tests

```bash
# Execute all tests
nx test my-app
```

The output is Vitest's own report of the test files that ran.

#### Watch Mode

```bash
# Run in watch mode (great for TDD)
nx test my-app --watch

# Tests re-run automatically when files change
```

#### Run Specific Tests

```bash
# Run tests matching pattern
nx test my-app --testPathPattern=Card

# Only runs tests in files containing "Card"
```

#### Coverage Report

```bash
# Generate coverage report
nx test my-app --coverage

# View coverage in terminal and HTML report
```

The coverage report is Vitest's own. It needs a coverage provider package such as `@vitest/coverage-v8` in your workspace.

#### CI Mode

```bash
# Run once without watching (nothing extra is passed to Vitest,
# which has no --ci flag; it detects CI from the CI environment variable)
nx test my-app --ci

# Exits with error code if tests fail
```

#### Custom Reporter

```bash
# Use verbose reporter
nx test my-app --reporter=verbose

# Use JSON reporter for tooling
nx test my-app --reporter=json

# Use HTML reporter
nx test my-app --reporter=html
```

#### Run Once

```bash
# The executor already runs `vitest run` unless --watch is set,
# so the deprecated `run` option has no effect
```

### Test File Structure

Vitest looks for test files with these patterns:

```
src/
├── components/
│   ├── Card.astro
│   └── Card.test.ts          # Component test
├── utils/
│   ├── formatDate.ts
│   └── formatDate.test.ts    # Utility test
└── pages/
    └── index.astro
```

### Example Test

```typescript
// src/components/Card.test.ts
import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Card from './Card.astro';

describe('Card component', () => {
  it('renders title correctly', async () => {
    const container = await AstroContainer.create();
    const result = await container.renderToString(Card, {
      props: { title: 'Test Title' },
    });

    expect(result).toContain('Test Title');
  });

  it('renders with default variant', async () => {
    const container = await AstroContainer.create();
    const result = await container.renderToString(Card, {
      props: { title: 'Test' },
    });

    expect(result).toContain('card--default');
  });
});
```

### Running Tests for Multiple Projects

```bash
# Run tests for all projects
nx run-many --target=test --all

# Run tests for specific projects
nx run-many --target=test --projects=my-app,shared-lib

# Run tests for affected projects
nx affected --target=test
```

### CI/CD Integration

```yaml
# GitHub Actions example
- name: Run tests with coverage
  run: nx affected --target=test --coverage

- name: Upload coverage reports
  uses: codecov/codecov-action@v5
  with:
    directory: ./coverage
```

---

## Sync Executor

The sync executor generates TypeScript types for content collections and other Astro features, enabling type-safe content queries.

### Purpose

Use the sync executor to:

- Generate types for content collections
- Create type definitions for `.astro` files
- Enable TypeScript autocomplete for content
- Update types when content schema changes

### Usage

```bash
# Generate types
nx run my-app:sync

# With verbose output
nx run my-app:sync --verbose
```

### Options

| Option           | Type       | Default      | Description                                                                                               |
| ---------------- | ---------- | ------------ | --------------------------------------------------------------------------------------------------------- |
| `root`           | `string`   | project root | Project root path (provided by Nx)                                                                        |
| `config`         | `string`   | -            | Path to Astro config file. When omitted, Astro finds `astro.config.*` itself and `--config` is not passed |
| `verbose`        | `boolean`  | `false`      | Enable verbose output                                                                                     |
| `additionalArgs` | `string[]` | -            | Additional CLI arguments to pass to Astro                                                                 |

### Generated Files

The sync executor creates type definition files:

```
apps/my-app/
├── .astro/
│   └── types.d.ts           # Generated types for content collections
└── src/
    ├── content.config.ts    # Content collection schema (you create it)
    └── env.d.ts             # Astro environment types
```

### Examples

#### Basic Sync

```bash
# Generate types for content collections
nx run my-app:sync
```

The executor runs `astro sync` and writes the types to `.astro/types.d.ts`.

#### After Schema Changes

```bash
# 1. Update content collection schema
# Edit src/content.config.ts

# 2. Regenerate types
nx run my-app:sync

# 3. TypeScript now has updated types
```

#### Verbose Mode

```bash
# See detailed sync information
nx run my-app:sync --verbose
```

### When to Run Sync

Run the sync executor when:

1. **Creating a new blog or content site**

   ```bash
   nx g @geekvetica/nx-astro:application my-blog
   # define your content collections, then:
   nx run my-blog:sync
   ```

2. **Adding content collections**

   ```bash
   # After creating src/content.config.ts
   nx run my-app:sync
   ```

3. **Changing content schema**

   ```bash
   # After modifying content collection schema
   nx run my-app:sync
   ```

4. **After upgrading Astro**

   ```bash
   # Update package.json
   npm install astro@latest

   # Regenerate types
   nx run my-app:sync
   ```

### Content Collections Example

```typescript
// src/content.config.ts (Astro 5 and later; Astro 6 and 7 need loaders)
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    pubDate: z.coerce.date(),
    author: z.string(),
    tags: z.array(z.string()).optional(),
  }),
});

export const collections = { blog };
```

After running `nx run my-app:sync`, you get type-safe queries. Entries have an `id` (there is no `slug`), and `render(entry)` from `astro:content` gives the content component:

```astro
---
// src/pages/blog/[...id].astro
import { getCollection, render } from 'astro:content';

export async function getStaticPaths() {
  const posts = await getCollection('blog');
  return posts.map((post) => ({ params: { id: post.id }, props: { post } }));
}

const { post } = Astro.props;
const { Content } = await render(post);
const title: string = post.data.title; // Type-safe
---

<h1>{title}</h1>
<Content />
```

### Automatic Type Generation

You can configure the dev and build executors to automatically run sync:

```json
// project.json
{
  "targets": {
    "dev": {
      "dependsOn": ["sync"]
    },
    "build": {
      "dependsOn": ["sync"]
    }
  }
}
```

Now types are generated automatically before dev and build:

```bash
# Automatically runs sync first
nx dev my-app
nx build my-app
```

### CI/CD Integration

Include sync in your CI pipeline to ensure types are current:

```yaml
# GitHub Actions example
- name: Generate content types
  run: nx run-many --target=sync --all

- name: Type check with fresh types
  run: nx run-many --target=check --all
```

### Caching

The sync target is not cached: it only writes `.astro/`, so it runs every time and always regenerates the types.

If your `project.json` already sets `cache: true` on the sync target (copied from an older plugin version), that setting keeps the old problem: a cache hit restores nothing, so `.astro/` stays missing. Remove `cache`, `inputs` and `outputs` from that target.

---

## Executor Task Dependencies

Executors can depend on other executors to ensure proper execution order:

```json
// project.json
{
  "targets": {
    "build": {
      "executor": "@geekvetica/nx-astro:build",
      "dependsOn": ["sync", "check", "^build"]
    },
    "preview": {
      "executor": "@geekvetica/nx-astro:preview",
      "dependsOn": ["build"]
    }
  }
}
```

With this configuration:

- `build` runs `sync` and `check` first, plus builds dependencies
- `preview` automatically builds before serving

---

## Common Workflows

### Development Workflow

```bash
# Start development server
nx dev my-app

# In another terminal: continuous type checking
nx check my-app --watch

# In another terminal: continuous testing
nx test my-app --watch
```

### Pre-Deployment Workflow

```bash
# 1. Generate content types
nx run my-app:sync

# 2. Run type checking
nx check my-app

# 3. Run tests
nx test my-app

# 4. Build for production
nx build my-app

# 5. Preview build locally
nx preview my-app

# 6. Deploy (manual or via CI/CD)
```

### CI/CD Workflow

```bash
# 1. Generate types for affected projects
nx affected --target=sync

# 2. Type check affected projects
nx affected --target=check

# 3. Test affected projects
nx affected --target=test --coverage

# 4. Build affected projects
nx affected --target=build

# 5. Deploy (environment-specific)
```

### Monorepo Parallel Execution

```bash
# Run dev servers for multiple apps
nx run-many --target=dev --projects=app1,app2,app3 --parallel=3

# Build all apps in parallel
nx run-many --target=build --all --parallel=5

# Run all checks in parallel
nx run-many --target=check --all --parallel
```

---

## Performance and Caching

The `build`, `check` and `test` executors benefit from Nx caching:

### Cached Executors

- **build** - Caches output files
- **check** - Caches type checking results
- **test** - Caches test results

### Uncached Executors

- **sync** - Runs every time; it only writes `.astro/`
- **dev** - Long-running server (not cacheable)
- **preview** - Long-running server (not cacheable)

### Cache Benefits

```bash
# First build (cold)
nx build my-app

# Second build (cached)
nx build my-app
# Nx read the output from the cache
```

### Cache Management

```bash
# Clear cache for a project
nx reset

# Clear cache and rebuild
nx reset && nx build my-app

# Skip cache (force execution)
nx build my-app --skip-nx-cache
```

---

## Next Steps

- Configure projects with the [Configuration Guide](./configuration.md)
- Learn about [Generators](./generators.md) to create projects and components
- Explore [Examples](./examples.md) for real-world usage patterns
- See the [API Reference](./api-reference.md) for complete schema documentation
- Set up [CI/CD](./ci-cd-setup.md) for automated builds and deploys
