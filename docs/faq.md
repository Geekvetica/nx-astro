# Frequently Asked Questions

Common questions about the nx-astro plugin and answers to help you get the most out of it.

## General Questions

### What is nx-astro?

nx-astro is an Nx plugin that integrates Astro framework with Nx monorepos. It provides:

- Generators to create Astro applications and components
- Executors to run dev servers, builds, and tests
- Automatic task inference via `createNodesV2`
- Full TypeScript support and type safety
- Nx caching for faster builds

### Why use Nx with Astro?

Nx provides several advantages for Astro projects:

**Performance Benefits:**

- Intelligent caching - build once, reuse everywhere
- Parallel execution - run multiple tasks simultaneously
- Affected detection - only build/test what changed

**Developer Experience:**

- Consistent commands across all projects
- Code generation with generators
- Dependency graph visualization
- Task orchestration and dependencies

**Monorepo Features:**

- Share components across multiple Astro apps
- Unified dependency management
- Atomic cross-project changes
- Consistent configuration

### Is nx-astro production-ready?

Yes! The plugin has:

- Unit tests and E2E tests for the generators and executors
- Comprehensive documentation

### Do I need to know Nx to use nx-astro?

Basic Nx knowledge is helpful but not required. If you know these commands, you're good to go:

```bash
nx dev my-app        # Start dev server
nx build my-app      # Build for production
nx test my-app       # Run tests
nx check my-app      # Type check
```

Learn more at [nx.dev](https://nx.dev).

---

## Setup and Installation

### How do I get started?

```bash
# 1. Create Nx workspace
npx create-nx-workspace@latest my-workspace

# 2. Install nx-astro
cd my-workspace
npm install --save-dev @geekvetica/nx-astro

# 3. Initialize plugin
nx g @geekvetica/nx-astro:init

# 4. Create first app
nx g @geekvetica/nx-astro:application my-app

# 5. Start development
nx dev my-app
```

### Can I add nx-astro to an existing Nx workspace?

Yes! If you already have an Nx workspace:

```bash
# Install the plugin
npm install --save-dev @geekvetica/nx-astro

# Initialize it
nx g @geekvetica/nx-astro:init

# Create Astro app
nx g @geekvetica/nx-astro:application my-astro-app
```

### Can I import existing Astro projects?

Yes! Use the `--importExisting` flag:

```bash
# Copy your project to apps directory
cp -r /path/to/my-astro-site apps/my-site

# Register it
nx g @geekvetica/nx-astro:application my-site --importExisting --directory=apps/my-site

# Verify it works
nx dev my-site
```

`--importExisting` only checks for an `astro.config.*` file and adds a `project.json`. It does not create a `package.json` or `tsconfig.json`, set `outDir`, or add the project's dependencies to the workspace. Without a `package.json` in the project, the build executor skips its dependency sync with a warning and Astro may not find your `@astrojs/*` integrations (see the [Monorepo Compatibility Guide](./MONOREPO-COMPATIBILITY.md)), so add one if you register a project this way. To have those handled, use the import generator instead (`nx g @geekvetica/nx-astro:import --source=/path/to/my-astro-site --name=my-site`).

See the [Migration Guide](./migration-guide.md) for detailed instructions.

### What versions are supported?

- **Nx**: 22.x, 23.x, 24.x
- **Astro**: 5.x, 6.x, 7.x
- **Node.js**: 22.12.0+ (22.23.4+ for Astro 7.4.7 and newer)
- **TypeScript**: 5.9.x or 6.x

On Nx 22 or 23, declare `@nx/devkit` and `@nx/js` in your workspace at the same version as `nx`. Otherwise a fresh pnpm install may resolve them to Nx 24, next to your older `nx`.

---

## Features and Capabilities

### What generators are available?

The plugin provides four generators:

1. **init** - Initialize the plugin in your workspace
2. **application** - Create an Astro application (or register one already in the workspace)
3. **component** - Generate Astro components
4. **import** - Copy an existing Astro project into the workspace

There is no library generator; use an Nx library generator such as `@nx/js:library` for shared code.

See the [Generators Guide](./generators.md) for details.

### What executors are available?

Six executors cover all Astro CLI commands:

1. **dev** - Development server with HMR
2. **build** - Production builds
3. **preview** - Preview production builds
4. **check** - Type checking and diagnostics
5. **test** - Run Vitest tests
6. **sync** - Generate content collection types

See the [Executors Guide](./executors.md) for details.

### Does it support SSR?

Yes! Configure SSR in `astro.config.mjs`:

```javascript
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  // Keep the outDir of the generated config (relative to the project)
  outDir: '../../dist/apps/my-app',
});
```

### Does it support content collections?

Absolutely! Content collections work seamlessly:

```bash
# Generate types for content collections
nx run my-app:sync

# Types are generated in .astro/types.d.ts
```

### Can I use UI frameworks (React, Vue, etc.)?

Yes! Install the integration and configure it:

```bash
# Install React integration
npm install @astrojs/react react react-dom

# Configure in astro.config.mjs
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()]
});
```

### Does it support Tailwind CSS?

Yes! Install and configure Tailwind:

```bash
# Install Tailwind with its Vite plugin (@astrojs/tailwind supports Astro 3-5 only)
pnpm add -Dw tailwindcss @tailwindcss/vite

# Configure in astro.config.mjs
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  vite: { plugins: [tailwindcss()] }
});
```

---

## Task Execution

### How does task inference work?

The plugin automatically detects Astro projects by looking for `astro.config.mjs`, `.js` or `.ts` files. When found, it creates targets (dev, build, preview, check, sync, and test when `vitest` is installed) without manual configuration.

You can view inferred configuration:

```bash
nx show project my-app
```

### Can I override inferred tasks?

Yes! Create a `project.json` file:

```json
{
  "name": "my-app",
  "targets": {
    "dev": {
      "executor": "@geekvetica/nx-astro:dev",
      "options": {
        "port": 3000,
        "host": true
      }
    }
  }
}
```

Explicit configuration overrides inferred configuration.

### Can I customize target names?

Yes! Configure in `nx.json`:

```json
{
  "plugins": [
    {
      "plugin": "@geekvetica/nx-astro",
      "options": {
        "devTargetName": "serve",
        "buildTargetName": "compile"
      }
    }
  ]
}
```

### How do I run multiple projects?

```bash
# Run specific projects
nx run-many --target=dev --projects=app1,app2 --parallel=2

# Run all projects
nx run-many --target=build --all

# Run affected projects only
nx affected --target=build
```

### What is "affected" detection?

Nx detects which projects changed based on git diff:

```bash
# Build only projects affected by changes
nx affected --target=build

# Test only affected projects
nx affected --target=test

# View affected projects
nx graph --affected
```

---

## Monorepo and Code Sharing

### How do I share components between apps?

Create a shared library:

```bash
# Create library
nx g @nx/js:library libs/shared-ui --bundler=none

# Add components
# libs/shared-ui/src/components/Button.astro

# Configure the path alias in the app's tsconfig.json (see below)

# Use in apps
import Button from '@my-org/shared-ui/components/Button.astro';
```

```json
// apps/my-app/tsconfig.json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@my-org/shared-ui/*": ["../../libs/shared-ui/src/*"]
    }
  }
}
```

The plugin finds imports in `.astro` files (frontmatter and processed scripts, not `is:inline`), so a library imported only from `.astro` files is in the Nx graph and `nx affected` works without `implicitDependencies`.

The application generator copies the workspace's path aliases into the app's `tsconfig.json` when it generates the app. The app's `paths` replaces the workspace's `paths`, so an alias for a library created later must be added to the app's `tsconfig.json` by hand.

See [Examples](./examples.md#shared-component-library) for complete guide.

### Can I share configuration across projects?

Yes! Use workspace-level configuration:

```json
// tsconfig.base.json
{
  "compilerOptions": {
    "strict": true
    // ... shared settings
  }
}

// apps/my-app/tsconfig.json
{
  "extends": "../../tsconfig.base.json"
}
```

### How do project dependencies work?

Nx automatically detects dependencies:

```typescript
// apps/app1 imports from apps/app2
import { helper } from '@my-org/app2';

// Nx knows app1 depends on app2
// nx build app1 will build app2 first
```

View the dependency graph:

```bash
nx graph
```

---

## Performance and Caching

### How does Nx caching work?

Nx caches task outputs based on inputs:

```bash
# First build (cold)
nx build my-app  # Runs Astro

# Second build (no changes)
nx build my-app  # Restored from the cache
```

Cache is invalidated when:

- Source files change
- Dependencies change
- Configuration changes
- Astro version changes

### What tasks are cached?

These executors benefit from caching:

- **build** - Caches output files
- **check** - Caches type checking results
- **test** - Caches test results

These are not cached:

- **dev** - Development server
- **preview** - Preview server
- **sync** - Writes `.astro/` only, so it runs every time

### Can I clear the cache?

```bash
# Clear all Nx caches
nx reset

# Force rebuild without cache
nx build my-app --skip-nx-cache
```

### Is there remote caching?

Yes! [Nx Cloud](https://nx.app) provides:

- Remote cache shared across team
- Distributed task execution
- CI analytics and insights

```bash
# Enable Nx Cloud
nx connect-to-nx-cloud
```

---

## TypeScript and Type Safety

### How is TypeScript configured?

The application generator writes two files. `tsconfig.base.json` in the project extends the workspace's root `tsconfig.base.json` and Astro's `astro/tsconfigs/strict`, and `tsconfig.json` extends that file:

```json
// apps/my-app/tsconfig.json
{
  "extends": "./tsconfig.base.json",
  "include": [".astro/types.d.ts", "**/*"],
  "exclude": ["dist"],
  "compilerOptions": {
    "paths": { "@/*": ["./src/*"] }
  }
}
```

The `paths` also hold the workspace aliases that existed when the app was generated. The app gets its own `baseUrl` only when the workspace config sets one.

The import generator writes the same two files, but the project keeps the `astro/tsconfigs/*` preset it had, or gets `astro/tsconfigs/base` when it had none.

### Are .astro files type-checked?

Yes! Use the check executor:

```bash
nx check my-app
```

This runs Astro's type checker which understands `.astro` files.

### Can I run `tsc -b` in the workspace?

Yes. A new app from the application generator passes it, and so does an imported project whose own code has no type errors, unless the workspace config sets `baseUrl` and you use TypeScript 6, which reports that option as deprecated. `tsc` checks only `.ts` files, not the code inside `.astro` files, so it does not replace `nx check`.

Apps generated or imported by an older version may fail. To fix one, extend Astro's preset after the workspace config in the project's `tsconfig.base.json` (keep its `compilerOptions`), and remove `baseUrl` from its `tsconfig.json` if the workspace config does not set it:

```json
// apps/my-app/tsconfig.base.json
{
  "extends": ["../../tsconfig.base.json", "astro/tsconfigs/strict"]
}
```

The preset turns on `strict`, so `nx check` can report new errors. Use `astro/tsconfigs/base` to avoid that; on TypeScript 6, where `strict` is on by default, also set `"strict": false`.

`tsc -b` also writes a `*.tsbuildinfo` file into the project. New apps ignore it; in the others, add `*.tsbuildinfo` to `.gitignore`.

### How do I get types for content collections?

```bash
# Generate types
nx run my-app:sync

# Types are generated in .astro/types.d.ts
# (src/env.d.ts only references them; the generator creates it)

# Now you have autocomplete (define the collection in src/content.config.ts first):
import { getCollection } from 'astro:content';
const posts = await getCollection('blog');
// posts is fully typed!
```

### Do path aliases work?

Yes! Configure in the project's `tsconfig.json`. A project's `paths` replace the workspace `paths` instead of merging with them, so list every alias the project needs (the application and import generators copy the workspace aliases that exist when they run):

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@components/*": ["./src/components/*"]
    }
  }
}
```

Use in code:

```typescript
import Button from '@components/Button.astro';
import { formatDate } from '@/lib/utils';
```

---

## Testing

### How do I test Astro components?

Use Vitest with Astro container:

```typescript
import { test, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Button from './Button.astro';

test('renders button', async () => {
  const container = await AstroContainer.create();
  const result = await container.renderToString(Button, {
    slots: { default: 'Click me' },
  });
  expect(result).toContain('Click me');
});
```

### Does it support E2E testing?

The plugin has no E2E generator or executor. Set up Playwright or Cypress with their own Nx plugins or tooling. The [E2E Testing Guide](./e2e-testing-guide.md) describes this plugin's own test suite.

### How do I run tests?

```bash
# Run tests
nx test my-app

# Run with coverage
nx test my-app --coverage

# Run in watch mode
nx test my-app --watch

# Run affected tests only
nx affected --target=test
```

---

## Deployment

### How do I deploy Astro apps from Nx?

Build your app, then deploy the output:

```bash
# Build for production
nx build my-app

# Output is in dist/apps/my-app
# Deploy this directory to your hosting provider
```

### What deployment platforms are supported?

All platforms that support Astro:

- **Netlify** - Static or SSR
- **Vercel** - Static or SSR
- **Cloudflare Pages** - Static or SSR
- **GitHub Pages** - Static only
- **AWS** - S3 (static) or Lambda (SSR)
- **Docker** - Custom deployments

See [Examples](./examples.md#deployment-examples) for configurations.

### Can I deploy multiple apps?

Yes! Build and deploy each:

```bash
# Build all apps
nx run-many --target=build --all

# Deploy individually
(cd dist/apps/marketing && netlify deploy)
(cd dist/apps/blog && netlify deploy)
```

Or use a monorepo deployment strategy:

```bash
# Deploy only affected apps in CI
nx affected --target=deploy
```

---

## CI/CD

### How do I set up CI/CD?

Use Nx affected commands in your CI:

```yaml
# GitHub Actions example
- name: Build affected
  run: nx affected --target=build --base=origin/main

- name: Test affected
  run: nx affected --target=test --base=origin/main
```

See the [CI/CD Setup Guide](./ci-cd-setup.md) for complete examples.

### What about Nx Cloud?

Nx Cloud provides:

- Remote caching for CI
- Distributed task execution
- CI analytics

```bash
# Connect to Nx Cloud
nx connect-to-nx-cloud

# CI runs are now much faster!
```

---

## Common Issues

### Build is slow

```bash
# Check if cache is working
nx build my-app
# Change nothing
nx build my-app  # Should be instant

# If not cached, check configuration
nx show project my-app
```

### Changes not reflected in dev mode

```bash
# Clear caches
nx reset
rm -rf node_modules/.cache

# Restart dev server
nx dev my-app
```

### Type errors in .astro files

```bash
# Generate types
nx run my-app:sync

# Run type checking
nx check my-app

# Restart TypeScript in IDE
```

See [Troubleshooting Guide](./troubleshooting.md) for more solutions.

---

## Best Practices

### Project Organization

```
workspace/
├── apps/              # Applications
│   ├── marketing/
│   ├── blog/
│   └── docs/
├── libs/              # Shared libraries
│   ├── shared-ui/
│   └── utils/
└── tools/             # Build tools
```

### Naming Conventions

- Use kebab-case for project names: `my-app`
- Use PascalCase for components: `Button.astro`
- Use camelCase for utilities: `formatDate.ts`

### Git Workflow

```bash
# Make changes
git add .
git commit -m "Add new feature"

# Test affected projects
nx affected --target=test

# Build affected projects
nx affected --target=build

# Push changes
git push
```

---

## Getting More Help

### Documentation

- [Generators Guide](./generators.md) - Create projects and components
- [Executors Guide](./executors.md) - Run tasks
- [Configuration Guide](./configuration.md) - Configure the plugin
- [Examples](./examples.md) - Real-world examples
- [Troubleshooting](./troubleshooting.md) - Common issues

### Community

- [GitHub Issues](https://github.com/geekvetica/nx-astro/issues) - Report bugs
- [Nx Discord](https://discord.gg/nx) - Get help from Nx community
- [Astro Discord](https://astro.build/chat) - Astro-specific questions

### Contributing

Want to contribute? See [CONTRIBUTING.md](../CONTRIBUTING.md) for guidelines.

---

## Still Have Questions?

If your question isn't answered here:

1. Check the [Troubleshooting Guide](./troubleshooting.md)
2. Search [GitHub Issues](https://github.com/geekvetica/nx-astro/issues)
3. Ask in [Discord](https://discord.gg/nx)
4. Create a new issue with your question

We're here to help!
