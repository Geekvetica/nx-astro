# Generators

Generators in the nx-astro plugin help you create and configure Astro projects and components within your Nx workspace. This guide covers all available generators with detailed usage examples.

## Overview

The nx-astro plugin provides four generators:

- **init** - Initialize the plugin in your workspace
- **application** - Create an Astro application, or register one that is already in the workspace
- **component** - Generate an Astro component
- **import** - Copy an existing Astro project into the workspace

There are no `library` or `configuration` generators. To share code between apps, create a library with an Nx library generator such as `@nx/js:library` (see [Sharing Code Between Apps](#sharing-code-between-apps)).

## Init Generator

The init generator sets up the nx-astro plugin in your Nx workspace by registering the plugin and installing required dependencies.

### Purpose

Use this generator when you first add the nx-astro plugin to your workspace. It ensures all necessary dependencies are installed and the plugin is properly configured.

### Usage

```bash
nx g @geekvetica/nx-astro:init
```

### Options

| Option            | Type      | Default  | Description                                                     |
| ----------------- | --------- | -------- | --------------------------------------------------------------- |
| `skipPackageJson` | `boolean` | `false`  | Skip adding Astro dependencies to package.json                  |
| `astroVersion`    | `string`  | `latest` | Major Astro version to install: `5`, `6`, `7` or `latest` (7.x) |

### What Gets Generated

The init generator:

1. Registers the nx-astro plugin in `nx.json` under the `plugins` array
2. Adds `astro` and `@astrojs/node` to your package.json dev dependencies when missing, and installs them (unless `skipPackageJson` is true)
3. Ensures the plugin is ready to detect Astro projects automatically

### Example

```bash
# Standard initialization
nx g @geekvetica/nx-astro:init

# Install a specific Astro major version
nx g @geekvetica/nx-astro:init --astroVersion=6

# Skip package.json updates (if dependencies already installed)
nx g @geekvetica/nx-astro:init --skipPackageJson
```

### When to Use

- First time setting up nx-astro in your workspace
- After adding the nx-astro package to your project
- Before creating your first Astro application

---

## Application Generator

The application generator creates a new Astro application, or registers an Astro project that is already in the workspace.

### Purpose

Use this generator to:

- Create a new Astro application from the `minimal` template
- Register an Astro project that already sits in a workspace folder (`--importExisting`)
- Set up project configuration with the standard targets

To copy a project from outside the workspace, use the [import generator](#import-generator).

### Usage

```bash
# Create a new application
nx g @geekvetica/nx-astro:application my-app

# Register an existing project that is already in apps/my-app
nx g @geekvetica/nx-astro:application my-app --importExisting
```

### Options

| Option           | Type      | Default     | Description                                                                                                    |
| ---------------- | --------- | ----------- | -------------------------------------------------------------------------------------------------------------- |
| `name`           | `string`  | -           | **Required.** Application name (must start with a letter and contain only alphanumeric characters and hyphens) |
| `directory`      | `string`  | -           | Directory of the application itself (e.g., 'apps/my-app'). If not provided, uses `apps/<name>`                 |
| `tags`           | `string`  | -           | Tags to add to the project (comma-separated, e.g., 'frontend,astro,public')                                    |
| `importExisting` | `boolean` | `false`     | Register an Astro project that already exists at the project directory (it needs an `astro.config.*` file)     |
| `template`       | `string`  | `"minimal"` | Starter template. Only `minimal` is accepted                                                                   |
| `skipFormat`     | `boolean` | `false`     | Skip formatting files after generation                                                                         |
| `astroVersion`   | `string`  | `"latest"`  | Deprecated. Has no effect; use `astroVersion` on the `init` generator                                          |

### Templates

There is one template, `minimal`: a basic homepage, a layout, a welcome component and a minimal configuration. The `blog` and `portfolio` templates do not exist. For a blog or portfolio, build on the generated app with Astro's content collections and pages.

### Generated Files

When creating a new application with the **minimal** template:

```
apps/my-app/
├── src/
│   ├── pages/
│   │   └── index.astro          # Homepage
│   ├── components/
│   │   └── Welcome.astro
│   ├── layouts/
│   │   └── Layout.astro
│   └── env.d.ts
├── public/                       # Static assets
│   └── favicon.svg
├── astro.config.mjs              # Astro configuration (static output)
├── tsconfig.base.json            # Extends the workspace base config and Astro's strict preset
├── tsconfig.json                 # Astro TypeScript configuration
├── package.json
├── project.json                  # Nx targets
└── .gitignore
```

### Workspace TypeScript Configuration

The generated project extends the root `tsconfig.base.json`. If the workspace has none, the generator creates it, unless a root `tsconfig.json` already holds the workspace options; then the project extends that file. It also extends `astro/tsconfigs/strict`, which wins over the workspace options, so a new app passes a plain `tsc -b`. `tsc` does not check the code inside `.astro` files; `nx check` does.

The generator also copies the workspace's path aliases into the app's own `tsconfig.json` `paths` at generation time. The app's `paths` replaces the workspace's `paths`, so an alias for a library created later must be added to the app's `tsconfig.json` by hand.

### Project Configuration

The generator writes a `project.json` with the standard targets:

```json
{
  "name": "my-app",
  "sourceRoot": "apps/my-app/src",
  "projectType": "application",
  "tags": ["frontend", "astro"]
}
```

(trimmed; the file also lists the targets below). The plugin infers the same targets when it detects `astro.config.mjs`, plus `test` when Vitest is installed:

- `dev` - Development server
- `build` - Production build
- `preview` - Preview built site
- `check` - Type checking
- `sync` - Generate types for content collections (run it with `nx run my-app:sync`)

### Usage Examples

#### Create a Basic Application

```bash
# Creates a minimal Astro app in apps/my-app
nx g @geekvetica/nx-astro:application my-app

# Same as above (minimal is the default and only template)
nx g @geekvetica/nx-astro:application my-app --template=minimal
```

#### Add Tags

```bash
nx g @geekvetica/nx-astro:application my-blog --tags="frontend,blog,content"
```

#### Custom Directory Structure

```bash
# Place app in a specific directory
nx g @geekvetica/nx-astro:application marketing-site --directory=apps/websites/marketing

# This creates: apps/websites/marketing/
```

#### Import Existing Project

```bash
# Register an Astro project that already sits in apps/legacy-site
nx g @geekvetica/nx-astro:application legacy-site --importExisting

# The generator does not copy files. It checks that an astro.config file
# exists in the project directory and registers the project.
```

The root `tsconfig.json` gets a reference to the project only when the project has its own `tsconfig.json`. If you add that file later, add the reference to the root `references` yourself.

### After Generation

Once the application is generated, you can:

```bash
# Start development server
nx dev my-app

# Build for production
nx build my-app

# Preview the built site
nx preview my-app

# Run type checking
nx check my-app

# Generate types for content collections
nx run my-app:sync
```

### Tips and Best Practices

1. **Use Tags for Organization**

   - Add meaningful tags to help organize large monorepos
   - Example: `--tags="frontend,public-facing,marketing"`

2. **Directory Structure**

   - Keep related apps together using the `directory` option
   - Follow a consistent naming convention across your monorepo

3. **Importing Existing Projects**

   - Ensure your existing project has an `astro.config.*` file
   - To copy a project from outside the workspace, use the import generator
   - Review generated configuration after import

4. **Monorepo Benefits**
   - Share components across multiple Astro apps
   - Use Nx caching for faster builds
   - Leverage dependency graph for impact analysis

---

## Component Generator

The component generator creates Astro components with consistent structure and optional exports.

### Purpose

Use this generator to:

- Create new Astro components with proper naming and location
- Maintain consistent component structure across your project
- Automatically export components from index files

### Usage

```bash
# Create a component in the default components directory
nx g @geekvetica/nx-astro:component Button --project=my-app

# Create a component in a subdirectory
nx g @geekvetica/nx-astro:component Button --project=my-app --directory=ui
```

### Options

| Option       | Type      | Default | Description                                                                                                     |
| ------------ | --------- | ------- | --------------------------------------------------------------------------------------------------------------- |
| `name`       | `string`  | -       | **Required.** Component name (must start with a letter, can contain letters, numbers, hyphens, and underscores) |
| `project`    | `string`  | -       | **Required.** The name of the Astro project where the component will be created                                 |
| `directory`  | `string`  | -       | Directory path within `src/components` (e.g., 'ui', 'forms', 'ui/buttons')                                      |
| `export`     | `boolean` | `false` | Add an export to `src/components/index.ts` for easy importing                                                   |
| `skipFormat` | `boolean` | `false` | Skip formatting files after generation                                                                          |

### Generated Files

The generator creates a single `.astro` file with a basic component structure:

```astro
---
export interface Props {
  // Add your props here
}
---

<div>
  <!-- Add your component content here -->
  <h2>Button Component</h2>
</div>

<style>
  /* Add your styles here */
</style>
```

### File Location

Components are created in the `src/components` directory of the target project:

```bash
# Without directory option
nx g @geekvetica/nx-astro:component Card --project=my-app
# Creates: apps/my-app/src/components/Card.astro

# With directory option
nx g @geekvetica/nx-astro:component Card --project=my-app --directory=ui
# Creates: apps/my-app/src/components/ui/Card.astro

# Nested directory
nx g @geekvetica/nx-astro:component PrimaryButton --project=my-app --directory=ui/buttons
# Creates: apps/my-app/src/components/ui/buttons/PrimaryButton.astro
```

### Usage Examples

#### Create a Simple Component

```bash
# Create a basic component
nx g @geekvetica/nx-astro:component Hero --project=my-app
```

Creates `src/components/Hero.astro`:

```astro
---
export interface Props {
  // Add your props here
}
---

<div>
  <!-- Add your component content here -->
  <h2>Hero Component</h2>
</div>

<style>
  /* Add your styles here */
</style>
```

#### Organize Components by Category

```bash
# UI components
nx g @geekvetica/nx-astro:component Button --project=my-app --directory=ui
nx g @geekvetica/nx-astro:component Card --project=my-app --directory=ui
nx g @geekvetica/nx-astro:component Modal --project=my-app --directory=ui

# Form components
nx g @geekvetica/nx-astro:component Input --project=my-app --directory=forms
nx g @geekvetica/nx-astro:component Select --project=my-app --directory=forms

# Layout components
nx g @geekvetica/nx-astro:component Header --project=my-app --directory=layout
nx g @geekvetica/nx-astro:component Footer --project=my-app --directory=layout
```

#### Create and Export Component

```bash
# Create component and add export to index.ts
nx g @geekvetica/nx-astro:component Button --project=my-app --export

# Now you can import like this:
# import { Button } from '../components';
```

When using `--export`, the generator creates or updates `src/components/index.ts`:

```typescript
export { default as Button } from './Button.astro';
```

#### Nested Component Structure

```bash
# Create deeply nested components
nx g @geekvetica/nx-astro:component PrimaryButton --project=my-app --directory=ui/buttons
nx g @geekvetica/nx-astro:component SecondaryButton --project=my-app --directory=ui/buttons
nx g @geekvetica/nx-astro:component IconButton --project=my-app --directory=ui/buttons

# Result:
# src/components/ui/buttons/PrimaryButton.astro
# src/components/ui/buttons/SecondaryButton.astro
# src/components/ui/buttons/IconButton.astro
```

### Component Naming Conventions

The generator follows Astro's naming conventions:

- **PascalCase**: Component names should use PascalCase (e.g., `MyComponent`, not `myComponent` or `my-component`)
- **File Extension**: Always uses `.astro` extension
- **Descriptive Names**: Use clear, descriptive names that indicate the component's purpose

```bash
# Good examples
nx g @geekvetica/nx-astro:component BlogPostCard --project=my-app
nx g @geekvetica/nx-astro:component NavigationMenu --project=my-app
nx g @geekvetica/nx-astro:component UserProfile --project=my-app

# Valid but less clear
nx g @geekvetica/nx-astro:component Card --project=my-app
nx g @geekvetica/nx-astro:component Menu --project=my-app
```

### Working with Generated Components

After generating a component, you can customize it:

1. **Add Props**

   ```astro
   ---
   interface Props {
     title: string;
     description?: string;
     variant?: 'primary' | 'secondary';
   }

   const { title, description, variant = 'primary' } = Astro.props;
   ---

   <div class={`card card--${variant}`}>
     <h2>{title}</h2>
     {description && <p>{description}</p>}
   </div>
   ```

2. **Add Slots**

   ```astro
   ---
   interface Props {
     title: string;
   }

   const { title } = Astro.props;
   ---

   <div class="container">
     <h2>{title}</h2>
     <slot />
   </div>
   ```

3. **Import and Use**

   ```astro
   ---
   import Card from '../components/ui/Card.astro';
   ---

   <Card title="Hello World" variant="primary">
     <p>Card content goes here</p>
   </Card>
   ```

### Tips and Best Practices

1. **Organize by Feature or Type**

   - Group related components together using the `directory` option
   - Consider directories like `ui`, `forms`, `layout`, `features`

2. **Use Consistent Naming**

   - Follow PascalCase for all component names
   - Use descriptive names that indicate purpose

3. **Leverage Exports**

   - Use `--export` for frequently used components
   - Create a component library pattern with barrel exports

4. **Component Structure**

   - Keep components focused on a single responsibility
   - Extract complex logic into separate utility files
   - Use TypeScript interfaces for type-safe props

5. **Reusability**
   - Design components to be reusable across pages
   - Use props and slots for flexibility
   - Consider creating a shared component library for multiple apps

### Multiple Projects

When working with multiple Astro applications in your monorepo:

```bash
# Create components in different projects
nx g @geekvetica/nx-astro:component Header --project=marketing-site
nx g @geekvetica/nx-astro:component Header --project=blog

# Share components by creating a library
# (for example: nx g @nx/js:library libs/shared-ui --bundler=none)
```

### Sharing Code Between Apps

The plugin has no library generator. Create a library with an Nx library generator and give the folder including `libs/` (without it, `@nx/js:library shared-ui` creates `shared-ui/` at the workspace root):

```bash
pnpm exec nx g @nx/js:library libs/shared-ui --bundler=none
```

Export your `.astro` components from the library's `src/index.ts` (for example `export { default as Button } from './lib/Button.astro';`) and import them through the path alias that the library generator adds to `tsconfig.base.json`.

- The plugin finds imports in `.astro` files (frontmatter and processed scripts, including `import('literal')` in markup, but not `is:inline`), so a library imported only from `.astro` files is in the Nx graph and `nx affected` works. No `implicitDependencies` entry is needed for that. Imports in `.mdx` files and `<script src>` files are not followed. After changing the aliases in a project's own `tsconfig.json`, run `nx reset`.
- The application generator copies the workspace's path aliases into the app's `tsconfig.json` when it generates the app. The app's `paths` replaces the workspace's `paths`, so an alias for a library created later must be added to the app's `tsconfig.json` by hand:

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

---

## Import Generator

The import generator copies an existing Astro project from a path outside (or inside) the workspace into a workspace directory and registers it as an Nx project.

### Usage

```bash
nx g @geekvetica/nx-astro:import --source=../my-astro-app --name=my-app --directory=apps/my-app
```

### Options

| Option        | Type      | Default                    | Description                                           |
| ------------- | --------- | -------------------------- | ----------------------------------------------------- |
| `source`      | `string`  | -                          | **Required.** Path to the existing Astro project      |
| `name`        | `string`  | source folder name         | Project name in the workspace                         |
| `directory`   | `string`  | `apps/<name>`              | Destination directory, relative to the workspace root |
| `tags`        | `string`  | -                          | Comma-separated tags                                  |
| `importPath`  | `string`  | `@<workspace-name>/<name>` | TypeScript path alias added to `tsconfig.base.json`   |
| `skipInstall` | `boolean` | `false`                    | Do not install dependencies after the import          |
| `skipFormat`  | `boolean` | `false`                    | Skip formatting files after generation                |

### What it does

- Validates the source (it needs an Astro config file and a `package.json` that lists `astro`) and copies the project files
- Adds `outDir` to `astro.config.mjs` so builds go to `dist/<project root>`, but only if the file does not already mention `outDir`. `astro.config.ts` and `.js` are not changed
- Replaces `tsconfig.json` with a generated one that extends a new `tsconfig.base.json`. The project's own `paths` are kept (merged with the workspace aliases), and so is the `astro/tsconfigs/*` preset it extended, also through a local config; without one it gets `astro/tsconfigs/base`. Other options, such as a `strict` set by hand, are dropped. The project passes a plain `tsc -b` when its own code has no type errors
- Replaces `package.json` with a minimal one that lists `astro` and `@astrojs/*` dependencies, in the versions of the workspace root: every `@astrojs/*` package of the workspace, and the root's version where it is newer than the source's
- Adds all of the source project's dependencies (optional ones are merged into `devDependencies`) to the workspace root `package.json`, except `workspace:`, `file:` and `link:` ones
- Creates `project.json` with `dev`, `build`, `preview`, `check` and `sync` targets. `test` is inferred by the plugin when `vitest` is in a `package.json`
- Adds the path alias to `tsconfig.base.json` (only if that file exists; it points to `<project root>/src/index.ts`) and a reference to the root `tsconfig.json`

---

## Common Workflows

### Starting a New Project

```bash
# 1. Initialize the plugin (first time only)
nx g @geekvetica/nx-astro:init

# 2. Create your application
nx g @geekvetica/nx-astro:application my-app

# 3. Start development
nx dev my-app
```

### Setting Up a Blog

```bash
# 1. Create the application
nx g @geekvetica/nx-astro:application my-blog --tags="content,blog"

# 2. Generate additional components
nx g @geekvetica/nx-astro:component BlogCard --project=my-blog --directory=blog --export
nx g @geekvetica/nx-astro:component AuthorBio --project=my-blog --directory=blog --export

# 3. Define a content collection in the app, then generate its types
nx run my-blog:sync

# 4. Start development
nx dev my-blog
```

### Building a Multi-App Site

```bash
# 1. Create main marketing site
nx g @geekvetica/nx-astro:application marketing --directory=apps/sites/marketing --tags="public,marketing"

# 2. Create blog
nx g @geekvetica/nx-astro:application blog --directory=apps/sites/blog --tags="public,content"

# 3. Create shared components
nx g @geekvetica/nx-astro:component Button --project=marketing --directory=ui --export
nx g @geekvetica/nx-astro:component Card --project=marketing --directory=ui --export

# 4. Build all sites
nx run-many --target=build --all
```

### Importing an Existing Project

```bash
# 1. Ensure plugin is initialized
nx g @geekvetica/nx-astro:init

# 2. Copy the project into the workspace
nx g @geekvetica/nx-astro:import --source=../existing-site --name=existing-site

# 3. Verify the import worked
nx build existing-site

# 4. Add components as needed
nx g @geekvetica/nx-astro:component NewFeature --project=existing-site
```

---

## Next Steps

- Learn about [Executors](./executors.md) to run development servers, builds, and more
- Configure your projects with the [Configuration Guide](./configuration.md)
- Explore [Examples](./examples.md) for real-world usage patterns
- See the [API Reference](./api-reference.md) for complete schema documentation
