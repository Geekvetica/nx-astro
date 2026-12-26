# nx-astro

> Nx plugin for Astro - Build fast websites with Astro in an Nx monorepo

**Documentation:** [nx-astro.geekveti.ca](https://nx-astro.geekveti.ca)

[![npm version](https://img.shields.io/npm/v/@geekvetica/nx-astro)](https://www.npmjs.com/package/@geekvetica/nx-astro)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Features

- **Automatic Task Inference** - Detects Astro projects and configures tasks automatically
- **Code Generators** - Scaffold applications and components with ease
- **Full TypeScript Support** - Type-safe configuration and development
- **Nx Caching** - Lightning-fast builds with intelligent caching
- **Content Collections** - First-class support for Astro content collections
- **SSR Support** - Build static sites or server-rendered applications
- **Testing Integration** - A `test` target is added automatically when Vitest is installed

## Quick Start

### Installation

```bash
# Create a new Nx workspace
npx create-nx-workspace@latest my-workspace

# Install nx-astro (at a pnpm workspace root use: pnpm add -Dw @geekvetica/nx-astro)
cd my-workspace
npm install --save-dev @geekvetica/nx-astro

# Initialize the plugin
nx g @geekvetica/nx-astro:init
```

### Create Your First Application

```bash
# Generate an Astro application
nx g @geekvetica/nx-astro:application my-app

# Start development server
nx dev my-app

# Build for production
nx build my-app
```

### Create Components

```bash
# Generate a component
nx g @geekvetica/nx-astro:component Button --project=my-app

# Generate a component in a subdirectory
nx g @geekvetica/nx-astro:component Card --project=my-app --directory=ui
```

## Available Commands

Once you have an Astro application in your workspace, you can run these commands:

```bash
# Development
nx dev my-app              # Start dev server with HMR
nx dev my-app --port=3000  # Custom port

# Building
nx build my-app            # Production build
nx build my-app --verbose  # Verbose output

# Preview
nx preview my-app          # Preview production build

# Type Checking
nx check my-app            # Run type checking
nx check my-app --watch    # Watch mode

# Testing
nx test my-app             # Run tests
nx test my-app --coverage  # With coverage

# Content Collections
nx run my-app:sync         # Generate content types
```

Use `nx run my-app:sync` for the sync target. `nx sync` is a built-in Nx command that runs Nx's own sync generators (TypeScript project references), not the Astro sync target.

## Monorepo Workflows

The plugin integrates seamlessly with Nx monorepo features:

```bash
# Run tasks for multiple projects
nx run-many --target=build --projects=app1,app2,app3

# Build all projects
nx run-many --target=build --all

# Build only affected projects (based on git changes)
nx affected --target=build

# View project graph
nx graph
```

## Templates

The application generator has one template, **minimal** (the default), a basic starter with essential files. `--astroVersion` on `application` is deprecated and has no effect; use it on `init`.

To add content collections, a blog or a portfolio, build them in the generated app with Astro's own features.

## Importing Existing Projects

Migrate existing Astro projects into your Nx workspace with the `import` generator:

```bash
# Import from a local path
nx g @geekvetica/nx-astro:import --source=../my-astro-app

# Import with custom name and directory
nx g @geekvetica/nx-astro:import --source=./external/astro-site --name=my-site --directory=apps/websites

# Import with tags for organization
nx g @geekvetica/nx-astro:import --source=/path/to/app --tags=astro,web,public-facing

# Import with custom TypeScript path alias
nx g @geekvetica/nx-astro:import --source=../app --name=my-app --importPath=@myorg/my-app
```

The import generator automatically:

- Validates the source has an Astro config file and a `package.json`
- Copies the project files (excluding node_modules, build outputs, lock files, `.env` files, etc.)
- Adds `outDir` to `astro.config.mjs` if it does not mention `outDir` (other config file names are not changed)
- Creates Nx project configuration with the `dev`, `build`, `preview`, `check` and `sync` targets
- Replaces the project's `tsconfig.json` and `package.json` with generated ones. Your own `paths` aliases (merged with the workspace aliases) and `astro/tsconfigs/*` preset are kept; other tsconfig options, such as a `strict` set by hand, are dropped, so re-add them
- Adds a path alias to `tsconfig.base.json` if that file exists
- Adds all of the source project's dependencies (optional ones are merged into `devDependencies`) to the workspace root `package.json`, except `workspace:`, `file:` and `link:` ones

After importing:

```bash
# Install dependencies
pnpm install

# Start development
nx dev my-site

# Build for production
nx build my-site
```

## Configuration

### Plugin Configuration

Configure the plugin in `nx.json`:

```json
{
  "plugins": [
    {
      "plugin": "@geekvetica/nx-astro",
      "options": {
        "devTargetName": "dev",
        "buildTargetName": "build",
        "checkTargetName": "check"
      }
    }
  ]
}
```

### Project Configuration

The plugin automatically infers tasks from `astro.config.{mjs,js,ts}`. To customize, create a `project.json`:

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
    },
    "build": {
      "executor": "@geekvetica/nx-astro:build",
      "options": {
        "outputPath": "../../dist/apps/my-app",
        "site": "https://example.com"
      }
    }
  }
}
```

`outputPath` is passed to Astro as `--outDir`, together with `--root` set to the project, so a relative path is relative to the project folder (hence `../../dist/apps/my-app`).

## Shared Libraries

Create shared component libraries for use across multiple Astro apps. The plugin has no library generator, so use an Nx one such as `@nx/js:library`. Pass the folder including `libs/`; without it the library is created in a folder at the workspace root and the alias points there:

```bash
nx g @nx/js:library libs/shared-ui --bundler=none
```

Export the components from the library's `src/index.ts`, and import them in an app page:

```ts
// libs/shared-ui/src/index.ts
export { default as Button } from './lib/Button.astro';
```

```astro
---
import { Button } from '@my-org/shared-ui';
---
```

The library generator adds the alias to the workspace `tsconfig.base.json`. An app's own `tsconfig.json` has its own `paths` that replace the workspace's, so for an app that was generated earlier, add the alias there too:

```json
{
  "compilerOptions": {
    "paths": {
      "@/*": ["./src/*"],
      "@my-org/shared-ui": ["../../libs/shared-ui/src/index.ts"]
    }
  }
}
```

Two things to know:

- The plugin detects imports in `.astro` files (frontmatter and processed scripts, not `is:inline`), so a library imported only from `.astro` files is in the Nx graph and `nx affected` works. No `implicitDependencies` workaround is needed. Imports in `.mdx` files and files loaded with `<script src>` are not followed. After changing a project's own `tsconfig.json` aliases, run `nx reset`.
- The application generator copies the workspace's path aliases into the app's `tsconfig.json` when it generates the app (the import generator does the same and merges them with the project's own `paths`). An alias for a library created later must be added to the app's `tsconfig.json` by hand, as above.

## Content Collections

Full support for Astro content collections with type generation:

```typescript
// src/content.config.ts (Astro 5 and later)
import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    pubDate: z.coerce.date(),
    description: z.string(),
  }),
});

export const collections = { blog };
```

```bash
# Generate types
nx run my-app:sync
```

```astro
---
import { getCollection, render } from 'astro:content';

const posts = await getCollection('blog'); // Fully typed
const { Content } = await render(posts[0]); // Entries have an `id`, not a `slug`
---

<Content />
```

Astro 6 and 7 need the loader-based `src/content.config.ts`; the older `src/content/config.ts` with `type: 'content'` no longer works. `nx run my-app:sync` is not cached and runs every time.

## SSR Support

Build server-rendered applications:

```javascript
// astro.config.mjs
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  // Keep the outDir that the generator created (relative to the project)
  outDir: '../../dist/apps/my-app',
});
```

```bash
nx build my-app
node dist/apps/my-app/server/entry.mjs
```

## Testing

The plugin adds a `test` target to projects when `vitest` is installed in the project or the workspace root. It does not install or configure Vitest. For example:

```typescript
// src/components/Button.test.ts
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

```bash
nx test my-app
nx test my-app --coverage
nx test my-app --watch
```

## Performance

Nx caches the `build`, `check` and (when present) `test` targets. A rebuild with unchanged inputs is restored from the cache instead of running Astro again.

## CI/CD Integration

Optimize your CI pipeline with affected detection:

```yaml
# .github/workflows/ci.yml
- name: Build affected projects
  run: nx affected --target=build --base=origin/main

- name: Test affected projects
  run: nx affected --target=test --base=origin/main
```

## Documentation

### Guides

- **[Generators Guide](../docs/generators.md)** - Create projects and components
- **[Executors Guide](../docs/executors.md)** - Run dev servers, builds, and tests
- **[Configuration Guide](../docs/configuration.md)** - Configure the plugin and projects
- **[Migration Guide](../docs/migration-guide.md)** - Migrate existing Astro projects
- **[Examples](../docs/examples.md)** - Real-world usage examples

### Reference

- **[API Reference](../docs/api-reference.md)** - Complete schemas and types
- **[FAQ](../docs/faq.md)** - Frequently asked questions
- **[Troubleshooting](../docs/troubleshooting.md)** - Common issues and solutions

### Setup

- **[CI/CD Setup Guide](../docs/ci-cd-setup.md)** - Configure continuous integration
- **[E2E Testing Guide](../docs/e2e-testing-guide.md)** - End-to-end testing setup
- **[Architecture](../docs/architecture.md)** - Technical architecture overview

## Requirements

- **Nx**: 22.x, 23.x, or 24.x
- **Astro**: 5.x, 6.x, or 7.x
- **Node.js**: 22.12.0 or higher (22.23.4 or higher for Astro 7.4.7 and newer)
- **TypeScript**: 5.9.x or 6.x (`astro check` does not support TypeScript 7 yet)

Astro 5.x and 6.x are still supported, with the same Node.js 22.12.0 minimum. Recent Astro 7 releases need a newer Node.js 22: Astro 7.4.7 and later require 22.23.4.

On Nx 22 or 23, declare `@nx/devkit` and `@nx/js` in your workspace at the same version as `nx`. Otherwise a fresh pnpm install may resolve them to Nx 24, next to your older `nx`.

## Version Support

| nx-astro | Astro | Node.js   | Status |
| -------- | ----- | --------- | ------ |
| 1.x      | 5.x   | >=22.12.0 | Active |
| 1.x      | 6.x   | >=22.12.0 | Active |
| 2.x      | 5.x   | >=22.12.0 | Active |
| 2.x      | 6.x   | >=22.12.0 | Active |
| 2.x      | 7.x   | >=22.12.0 | Active |
| 3.x      | 5.x   | >=22.12.0 | Active |
| 3.x      | 6.x   | >=22.12.0 | Active |
| 3.x      | 7.x   | >=22.12.0 | Active |

Nx 22 and 23 are supported since 3.0.0, and Nx 24 since 3.1.0.

### Astro Version Selection

When initializing the plugin, you can specify which major Astro version to install:

```bash
# Install with Astro 7.x (default)
nx g @geekvetica/nx-astro:init

# Install with Astro 7.x explicitly
nx g @geekvetica/nx-astro:init --astroVersion=7

# Install with Astro 6.x
nx g @geekvetica/nx-astro:init --astroVersion=6

# Install with Astro 5.x
nx g @geekvetica/nx-astro:init --astroVersion=5
```

The plugin will automatically detect an existing Astro installation and use that version range.

Note: regardless of Astro major version selection, this plugin requires Node.js 22.12.0 or higher. Your Astro version may require a newer one.

### Migrating from Astro 6 to Astro 7

If you have an existing project using Astro 6 and want to upgrade to Astro 7:

1. Update your workspace dependencies:

   ```bash
   pnpm add -Dw astro@^7.3.6 @astrojs/node@^11.1.7
   ```

   Update any other `@astrojs/*` integrations to their Astro 7 compatible majors as well.

2. Node.js 22.12.0 or later (22.23.4 or later for Astro 7.4.7 and newer)

3. Key breaking changes in Astro 7:
   - Vite 8 (check Vite plugin compatibility)
   - Rust-based compiler replaces the Go compiler and is stricter about invalid HTML (e.g. unclosed tags now error). Remove `experimental.rustCompiler` if set.
   - `compressHTML` defaults to `'jsx'`. Set `compressHTML: true` to keep the previous HTML-aware whitespace handling.
   - Markdown is rendered by Sätteri by default. To keep remark/rehype plugins, install `@astrojs/markdown-remark` and set `markdown.processor: unified()`.
   - Advanced routing is stable and uses `src/fetch.ts` as its entrypoint. Move `experimental.advancedRouting.fetchFile` to the top-level `fetchFile` option (or set `fetchFile: null` to disable it).
   - `@astrojs/db` and the `astro db` / `astro login` / `astro link` CLI commands are removed.
   - Deprecated `astro:transitions` helpers (`TRANSITION_*` constants, `isTransition*Event()`, `createAnimationScope()`) are removed.

4. `astro dev` now detaches into the background when an AI coding agent is detected. The nx-astro `dev` executor keeps the server in the foreground (it sets `ASTRO_DEV_BACKGROUND=0`) so Nx can supervise it. Set `ASTRO_DEV_BACKGROUND=1` yourself to opt back in.

### Migrating from Astro 5 to Astro 6

If you have an existing project using Astro 5 and want to upgrade to Astro 6:

1. Update your workspace dependencies:

   ```bash
   pnpm add -Dw astro@^6.2.0 @astrojs/node@^10.0.0
   ```

2. Ensure Node.js version is 22.12.0 or higher

3. Update content collections to use the Content Layer API (legacy collections are removed in Astro 6)

4. If you need a migration helper, enable the legacy compatibility flag in your `astro.config.mjs`:

   ```js
   export default defineConfig({
     legacy: {
       collectionsBackwardsCompat: true,
     },
   });
   ```

5. Key breaking changes in Astro 6:
   - Node 18/20 support dropped (requires Node 22.12.0+)
   - Vite 7.0 (check Vite plugin compatibility)
   - Zod 4.0 (update content schemas if using custom validation)
   - `Astro.glob()` removed (use `import.meta.glob()` instead)
   - CJS config files removed (use `.mjs` or `.ts`)
   - Legacy content collections removed (migrate to Content Layer API)

## Generators

| Generator     | Description                                     |
| ------------- | ----------------------------------------------- |
| `init`        | Initialize the nx-astro plugin                  |
| `application` | Create a new Astro application from a template  |
| `import`      | Import an existing Astro project into workspace |
| `component`   | Generate an Astro component                     |

## Executors

| Executor  | Description                       |
| --------- | --------------------------------- |
| `dev`     | Run development server with HMR   |
| `build`   | Build for production              |
| `preview` | Preview production build          |
| `check`   | Run TypeScript type checking      |
| `test`    | Run Vitest tests                  |
| `sync`    | Generate content collection types |

## Examples

### Monorepo with Multiple Sites

```
my-workspace/
├── apps/
│   ├── marketing/      # Main website
│   ├── blog/           # Company blog
│   └── docs/           # Documentation
└── libs/
    └── shared-ui/      # Shared components
```

```bash
# Build all sites
nx run-many --target=build --all

# Run dev servers with different ports (set server.port in each astro.config.*,
# or pass --port)
nx dev marketing --port=4321
nx dev blog --port=4322
nx dev docs --port=4323
```

### Blog with Content Collections

```bash
# Create the application
nx g @geekvetica/nx-astro:application my-blog

# Define a collection in src/content.config.ts and add posts under
# src/content/blog/ (see above), then generate types for content
nx run my-blog:sync
```

### Shared Component Library

```bash
# Create library
nx g @nx/js:library libs/shared-ui --bundler=none

# Add components
# libs/shared-ui/src/components/Button.astro
# libs/shared-ui/src/components/Card.astro

# Export them from libs/shared-ui/src/index.ts, then import them in an app
# (add the alias to the app's tsconfig.json if the app was generated earlier)
import { Button, Card } from '@my-org/shared-ui';
```

## Community

- **GitHub**: [Report issues](https://github.com/geekvetica/nx-astro/issues)
- **Discussions**: [Ask questions](https://github.com/geekvetica/nx-astro/discussions)
- **Nx Community**: [Join Discord](https://discord.gg/nx)
- **Astro Community**: [Join Discord](https://astro.build/chat)

## Contributing

Contributions are welcome! See [CONTRIBUTING.md](../CONTRIBUTING.md) for guidelines.

## License

MIT © Geekvetica Paweł Wojciechowski

---

## Support

Having issues? Check the [Troubleshooting Guide](../docs/troubleshooting.md) or [open an issue](https://github.com/geekvetica/nx-astro/issues).

## Changelog

See [releases](https://github.com/geekvetica/nx-astro/releases) for version history.
