## 3.2.1 (2026-12-04)

### 🚀 Features

- add the site app with themed Starlight docs and a test harness ([#255](https://github.com/Geekvetica/nx-astro/issues/255))
- build the landing page ([#256](https://github.com/Geekvetica/nx-astro/issues/256))
- document getting started, import, sharing code and the reference ([#257](https://github.com/Geekvetica/nx-astro/issues/257))
- document configuration, CI, examples, migration and help ([#258](https://github.com/Geekvetica/nx-astro/issues/258))
- test the QA server's site and the 404 page in the browser ([46a417e](https://github.com/Geekvetica/nx-astro/commit/46a417e))
- serve the site from an nginx container image ([9332a7c](https://github.com/Geekvetica/nx-astro/commit/9332a7c))
- test the Bun setup end to end and document it on the site ([#274](https://github.com/Geekvetica/nx-astro/issues/274))
- count clicks on the GitHub and npm links of the site ([#278](https://github.com/Geekvetica/nx-astro/issues/278))
- **site:** count visits, copies and credit clicks with Umami ([#273](https://github.com/Geekvetica/nx-astro/issues/273))

### 🩹 Fixes

- rerun the workflow config guard when the config changes ([74a8608](https://github.com/Geekvetica/nx-astro/commit/74a8608))
- correct documented limits and tighten the journey test ([2f8e0f1](https://github.com/Geekvetica/nx-astro/commit/2f8e0f1))
- parse test HTML without regex tag stripping ([b4203fc](https://github.com/Geekvetica/nx-astro/commit/b4203fc))
- hint at -W for Yarn Classic in the landing hero ([3e7c936](https://github.com/Geekvetica/nx-astro/commit/3e7c936))
- make the site smoke test and nginx config more robust ([37767eb](https://github.com/Geekvetica/nx-astro/commit/37767eb))
- check the site's own 404 page and run the stock nginx control in CI ([ef36325](https://github.com/Geekvetica/nx-astro/commit/ef36325))
- smoke test every page the site's sitemaps list ([a4e6df5](https://github.com/Geekvetica/nx-astro/commit/a4e6df5))
- hide the base image's 50x page and match FROM in any case ([736bf42](https://github.com/Geekvetica/nx-astro/commit/736bf42))
- tighten the click-event tests and notes after review ([#278](https://github.com/Geekvetica/nx-astro/issues/278))
- anchor the manifest repository check and state the weaker Nx guard ([36095d0](https://github.com/Geekvetica/nx-astro/commit/36095d0))
- **ci:** pass the base branch name through an environment variable ([fe17a86](https://github.com/Geekvetica/nx-astro/commit/fe17a86))
- **e2e:** clear AI_AGENT for the Bun workspace and list the e2e-bun job ([3900fe6](https://github.com/Geekvetica/nx-astro/commit/3900fe6))
- **site:** count the help page credit and state every field collected ([#273](https://github.com/Geekvetica/nx-astro/issues/273))
- **site:** serve the Umami tracker from the site itself ([#273](https://github.com/Geekvetica/nx-astro/issues/273))

### 🏡 Chore

- run CI on pull requests to feature branches and record the site brief ([#249](https://github.com/Geekvetica/nx-astro/issues/249))
- configure the agent workflow and check formatting in CI ([b05dce0](https://github.com/Geekvetica/nx-astro/commit/b05dce0))
- build only the plugin before versioning ([adea129](https://github.com/Geekvetica/nx-astro/commit/adea129))
- configure browser QA for the site ([ac0559f](https://github.com/Geekvetica/nx-astro/commit/ac0559f))
- add keywords for the Astro integrations library ([e6db619](https://github.com/Geekvetica/nx-astro/commit/e6db619))
- stop declaring nx as a peer dependency ([7bfcea2](https://github.com/Geekvetica/nx-astro/commit/7bfcea2))

### ❤️ Thank You

- Pawel Wojciechowski @pwojciechowski

## 3.2.0 (2026-12-03)

### 🚀 Features

- **graph:** extract module specifiers from .astro files ([262f806](https://github.com/Geekvetica/nx-astro/commit/262f806))
- **graph:** add createDependencies for imports in .astro files ([47cfee6](https://github.com/Geekvetica/nx-astro/commit/47cfee6))

### 🩹 Fixes

- recognise bun.lock in the import generator and check last in detection ([ad6a3b0](https://github.com/Geekvetica/nx-astro/commit/ad6a3b0))
- **build:** document mode as Astro's environment mode and deprecate unused options ([547749a](https://github.com/Geekvetica/nx-astro/commit/547749a))
- **check:** add -w to pnpm installs at a workspace root and detect bun.lock ([4d73a89](https://github.com/Geekvetica/nx-astro/commit/4d73a89))
- **executors:** stop defaulting config and port so Astro resolves them ([67adfce](https://github.com/Geekvetica/nx-astro/commit/67adfce))
- **executors:** quote arguments in shell command strings ([347ed90](https://github.com/Geekvetica/nx-astro/commit/347ed90))
- **executors:** pass additionalArgs to the shell verbatim ([3570228](https://github.com/Geekvetica/nx-astro/commit/3570228))
- **generators:** copy workspace aliases into the generated app tsconfig ([ee96f6e](https://github.com/Geekvetica/nx-astro/commit/ee96f6e))
- **generators:** keep workspace and project aliases in the imported app tsconfig ([c53d887](https://github.com/Geekvetica/nx-astro/commit/c53d887))
- **generators:** stop offering application options that do nothing ([188a772](https://github.com/Geekvetica/nx-astro/commit/188a772))
- **generators:** keep inherited aliases and leave absolute alias targets alone ([6a83d8a](https://github.com/Geekvetica/nx-astro/commit/6a83d8a))
- **generators:** keep the default @/* when an inherited one escapes the project ([b1ebff2](https://github.com/Geekvetica/nx-astro/commit/b1ebff2))
- **graph:** do not lose .astro imports when the scanner meets odd syntax ([39e94ef](https://github.com/Geekvetica/nx-astro/commit/39e94ef))
- **graph:** resolve tsconfig path targets like TypeScript does ([ad2bbe7](https://github.com/Geekvetica/nx-astro/commit/ad2bbe7))
- **graph:** never throw from createDependencies and correct its caching note ([0a4e002](https://github.com/Geekvetica/nx-astro/commit/0a4e002))
- **graph:** make the .astro scanner terminate and cover more layouts ([6c53a7d](https://github.com/Geekvetica/nx-astro/commit/6c53a7d))
- **graph:** do not let an existing root project target shadow a project one ([382c5b4](https://github.com/Geekvetica/nx-astro/commit/382c5b4))
- **graph:** skip leading comments without exponential backtracking ([ca960b5](https://github.com/Geekvetica/nx-astro/commit/ca960b5))
- **plugin:** depend on the configured build and sync target names ([f018f00](https://github.com/Geekvetica/nx-astro/commit/f018f00))
- **plugin:** name projects that have no package.json or project.json ([dd78cf2](https://github.com/Geekvetica/nx-astro/commit/dd78cf2))
- **plugin:** keep dependency builds for custom build target names ([0fefd61](https://github.com/Geekvetica/nx-astro/commit/0fefd61))
- **plugin:** lowercase the inferred project name and correct its comment ([42da1f6](https://github.com/Geekvetica/nx-astro/commit/42da1f6))
- **sync:** do not cache the sync target ([bbfe8d4](https://github.com/Geekvetica/nx-astro/commit/bbfe8d4))
- **test:** do not pass --ci to vitest and let run disable watch ([fd23b38](https://github.com/Geekvetica/nx-astro/commit/fd23b38))
- **test:** let an explicit watch win over run ([0cca37f](https://github.com/Geekvetica/nx-astro/commit/0cca37f))

### ❤️ Thank You

- Pawel Wojciechowski @pwojciechowski

## 3.1.1 (2026-12-03)

### 🩹 Fixes

- **executors:** do not limit command output size ([84def8d](https://github.com/Geekvetica/nx-astro/commit/84def8d))
- **generators:** create the root tsconfig.base.json that projects extend ([3c5646c](https://github.com/Geekvetica/nx-astro/commit/3c5646c))
- **generators:** extend an existing root tsconfig.json instead of shadowing it ([41796c4](https://github.com/Geekvetica/nx-astro/commit/41796c4))
- **init:** install the packages the generator adds ([7fe3bf9](https://github.com/Geekvetica/nx-astro/commit/7fe3bf9))

### ❤️ Thank You

- Pawel Wojciechowski @pwojciechowski

## 3.1.0 (2026-12-03)

### 🚀 Features

- **nx-astro:** support Nx 24 hosts ([f0ec82d](https://github.com/Geekvetica/nx-astro/commit/f0ec82d))

### 🩹 Fixes

- **deps:** override vulnerable transitive dependencies ([921cafe](https://github.com/Geekvetica/nx-astro/commit/921cafe))

### 🏡 Chore

- **deps:** update minor and patch dependencies ([afeeba8](https://github.com/Geekvetica/nx-astro/commit/afeeba8))

### ❤️ Thank You

- Pawel Wojciechowski @pwojciechowski

## 3.0.4 (2026-11-09)

### 🩹 Fixes

- **e2e:** pin the test workspace to Nx 23 ([84879c3](https://github.com/Geekvetica/nx-astro/commit/84879c3))
- **e2e:** pin @emnapi/runtime for the check executor test ([c5f9830](https://github.com/Geekvetica/nx-astro/commit/c5f9830))

### 🏡 Chore

- **deps:** bump @astrojs/node from 11.1.8 to 11.1.11 ([2c97530](https://github.com/Geekvetica/nx-astro/commit/2c97530))
- **deps:** bump astro from 7.4.0 to 7.4.7 ([9902007](https://github.com/Geekvetica/nx-astro/commit/9902007))
- **deps-dev:** bump the dev-dependencies group across 1 directory with 8 updates ([389bc50](https://github.com/Geekvetica/nx-astro/commit/389bc50))

### ❤️ Thank You

- Pawel Wojciechowski @pwojciechowski

## 3.0.3 (2026-10-20)

### 🩹 Fixes

- **deps:** override handlebars to 4.7.10 for security advisories ([ae31bd3](https://github.com/Geekvetica/nx-astro/commit/ae31bd3))
- **e2e:** pin the pnpm version used by the e2e consumer workspace ([#186](https://github.com/Geekvetica/nx-astro/issues/186))
- **e2e:** address review of the pinned pnpm setup ([04b8431](https://github.com/Geekvetica/nx-astro/commit/04b8431))
- **import:** keep the JSON parse error as cause when package.json is invalid ([ef17de2](https://github.com/Geekvetica/nx-astro/commit/ef17de2))
- **release:** make the documented nx release flow work locally ([#187](https://github.com/Geekvetica/nx-astro/issues/187))
- **release:** rebuild before the checklist's pack check; pin commit and tag settings ([#190](https://github.com/Geekvetica/nx-astro/issues/190))

### 🏡 Chore

- add es2022.error to the TypeScript lib for Error cause typings ([619c375](https://github.com/Geekvetica/nx-astro/commit/619c375))
- **deps:** bump @astrojs/node from 11.1.7 to 11.1.8 ([#198](https://github.com/Geekvetica/nx-astro/pull/198))
- **deps:** bump astro from 7.3.8 to 7.4.0 ([#197](https://github.com/Geekvetica/nx-astro/pull/197))
- **deps-dev:** bump ts-jest from 29.4.14 to 29.4.15 in the jest group ([#196](https://github.com/Geekvetica/nx-astro/pull/196))
- **deps-dev:** bump typescript-eslint ([#195](https://github.com/Geekvetica/nx-astro/pull/195))
- **deps-dev:** bump eslint ([#199](https://github.com/Geekvetica/nx-astro/pull/199))
- **deps-dev:** bump @eslint/js from 9.39.5 to 10.0.1 ([a7bfd43](https://github.com/Geekvetica/nx-astro/commit/a7bfd43))

### ❤️ Thank You

- Pawel Wojciechowski @pwojciechowski

## 3.0.2 (2026-10-14)

### 🏡 Chore

- **deps:** bump astro from 7.3.7 to 7.3.8 ([#180](https://github.com/Geekvetica/nx-astro/pull/180))
- **deps-dev:** bump eslint from 9.39.5 to 10.12.0 ([#181](https://github.com/Geekvetica/nx-astro/pull/181))
- **deps-dev:** bump @types/node from 25.6.2 to 26.6.5 ([#184](https://github.com/Geekvetica/nx-astro/pull/184))
- **deps-dev:** bump the dev-dependencies group with 2 updates ([#183](https://github.com/Geekvetica/nx-astro/pull/183))
- **ci:** bump pnpm/action-setup from 6.0.10 to 6.1.0 ([#179](https://github.com/Geekvetica/nx-astro/pull/179))

### ❤️ Thank You

- Paweł Wojciechowski @pwojciechowski

## 3.0.1 (2026-10-08)

### 🩹 Fixes

- stop inferring an Astro project from the e2e fixture ([#176](https://github.com/Geekvetica/nx-astro/pull/176))
- **ci:** extract release notes for '#' and '##' changelog headings ([#178](https://github.com/Geekvetica/nx-astro/pull/178))
- **nx-astro:** use npm's normalized repository URL ([#172](https://github.com/Geekvetica/nx-astro/pull/172))
- **nx-astro:** strip slashes and block comments in linear time ([56406c2](https://github.com/Geekvetica/nx-astro/commit/56406c2))
- **nx-astro:** do not follow symlinks when importing a project ([930b2d0](https://github.com/Geekvetica/nx-astro/commit/930b2d0))
- **nx-astro:** parse Astro config in linear time throughout ([eac34ce](https://github.com/Geekvetica/nx-astro/commit/eac34ce))
- **nx-astro:** do not block when an imported file is swapped for a FIFO ([299180f](https://github.com/Geekvetica/nx-astro/commit/299180f))
- **nx-astro:** keep skipping unreachable project package.json files ([dc0bca4](https://github.com/Geekvetica/nx-astro/commit/dc0bca4))
- **nx-astro:** split Astro config lines on every line terminator ([aa1545b](https://github.com/Geekvetica/nx-astro/commit/aa1545b))

### ❤️ Thank You

- Paweł Wojciechowski @pwojciechowski

# 3.0.0 (2026-10-08)

### 🚀 Features

- astro update ([7e276e5](https://github.com/Geekvetica/nx-astro/commit/7e276e5))
- add Astro 7 support with new config options and dev server handling ([#168](https://github.com/Geekvetica/nx-astro/pull/168))
- ⚠️ **nx-astro:** build on Nx 23 and support Nx 22–23 hosts ([#170](https://github.com/Geekvetica/nx-astro/pull/170), [#169](https://github.com/Geekvetica/nx-astro/issues/169))

### ⚠️ Breaking Changes

- **nx-astro:** build on Nx 23 and support Nx 22–23 hosts ([#170](https://github.com/Geekvetica/nx-astro/pull/170), [#169](https://github.com/Geekvetica/nx-astro/issues/169))
  @geekvetica/nx-astro now requires Nx 22 or 23; Nx 21 is no longer supported.
  Closes #169

### ❤️ Thank You

- Paweł Wojciechowski @pwojciechowski

# 2.0.0 (2026-05-11)

### 🚀 Features

- add Astro 6.2 support with backward compatibility for Astro 5.x ([5710f62](https://github.com/Geekvetica/nx-astro/commit/5710f62))
- **build:** add optional package artifacts for Astro builds ([#38](https://github.com/Geekvetica/nx-astro/issues/38))

### 🩹 Fixes

- review comments ([743745e](https://github.com/Geekvetica/nx-astro/commit/743745e))
- update CI to use Node.js 22.x required by Astro 6 ([4b49145](https://github.com/Geekvetica/nx-astro/commit/4b49145))
- address PR review feedback ([#97](https://github.com/Geekvetica/nx-astro/pull/97))
- **build:** add missing @nx/js runtime dependency ([8204081](https://github.com/Geekvetica/nx-astro/commit/8204081))
- **build:** align generated package artifacts with Astro outDir resolution ([0ea04d8](https://github.com/Geekvetica/nx-astro/commit/0ea04d8))
- **ci:** use pnpm exec nx and allow nx build scripts in e2e bootstrap ([b09702c](https://github.com/Geekvetica/nx-astro/commit/b09702c))
- **e2e:** move test workspace to OS tmpdir to avoid gitignore conflict with create-nx-workspace@latest ([dd45625](https://github.com/Geekvetica/nx-astro/commit/dd45625))
- **e2e:** add --skipGit to create-nx-workspace and remove debug code ([cd0142e](https://github.com/Geekvetica/nx-astro/commit/cd0142e))
- **e2e:** handle pnpm 10+ build script restrictions and improve cache test ([4adfe27](https://github.com/Geekvetica/nx-astro/commit/4adfe27))
- **e2e:** preconfigure pnpm build policy for workspace bootstrap ([2c7cc73](https://github.com/Geekvetica/nx-astro/commit/2c7cc73))
- **e2e:** allow pnpm nx bootstrap during create-nx-workspace ([3e99aae](https://github.com/Geekvetica/nx-astro/commit/3e99aae))
- **e2e:** use npx for workspace bootstrap to avoid pnpm config conflict ([faf1b95](https://github.com/Geekvetica/nx-astro/commit/faf1b95))

### ❤️ Thank You

- Paweł Wojciechowski @pwojciechowski

## 1.0.8 (2025-10-22)

### 🚀 Features

- added creation of minimal package.json for build and versioning compatibility ([90596e2](https://github.com/Geekvetica/nx-astro/commit/90596e2))

### 🩹 Fixes

- e2e tests ([52fe8cb](https://github.com/Geekvetica/nx-astro/commit/52fe8cb))
- e2e tests ([36e02d3](https://github.com/Geekvetica/nx-astro/commit/36e02d3))
- e2e tests ([c717055](https://github.com/Geekvetica/nx-astro/commit/c717055))
- e2e tests ([980e080](https://github.com/Geekvetica/nx-astro/commit/980e080))
- e2e caching test ([60b45bf](https://github.com/Geekvetica/nx-astro/commit/60b45bf))
- **e2e:** remove unnecessary pnpm install that fails in CI ([29bcbf0](https://github.com/Geekvetica/nx-astro/commit/29bcbf0))

### ❤️ Thank You

- Paweł Wojciechowski

## 1.0.7 (2025-10-20)

### 🩹 Fixes

- sync task conflicts with nx sync ([1481179](https://github.com/Geekvetica/nx-astro/commit/1481179))
- e2e tests ([930a36f](https://github.com/Geekvetica/nx-astro/commit/930a36f))

### ❤️ Thank You

- Paweł Wojciechowski

## [1.0.6] - 2025-10-19

### Fixed

- **Import generator now automatically configures `outDir`** in `astro.config.mjs` to align with Nx output structure (`dist/{projectRoot}`)
  - Fixes issue where preview command couldn't find build output after importing projects
  - Injects `outDir` configuration pointing to `{workspaceRoot}/dist/{projectRoot}`
  - Works for projects at any nesting depth (e.g., `apps/my-app`, `apps/websites/marketing`)
  - Preserves all existing Astro configuration properties
  - Skips injection if `outDir` is already configured

- **Fixed TypeScript sync conflicts** for Astro projects
  - Added metadata to sync target to prevent `@nx/js:typescript-sync` auto-detection
  - Astro projects use their own sync (`astro sync`) for content collection types
  - Prevents errors when workspace uses `tsconfig.base.json` convention (no root `tsconfig.json`)
  - Application and import generators create projects with Astro-specific metadata

### Changed

- Import generator now modifies imported `astro.config.mjs` files
  - Automatically injects `outDir` configuration during import process
  - Configuration is workspace-structure-aware (uses `offsetFromRoot` for correct paths)

- Sync target includes explicit metadata to identify technology and prevent conflicts:
  ```json
  {
    "metadata": {
      "technologies": ["astro"],
      "description": "Generate TypeScript types for Astro Content Collections and modules (via astro sync)"
    }
  }
  ```

### Documentation

- **Added comprehensive troubleshooting guide** ([TROUBLESHOOTING.md](./TROUBLESHOOTING.md))
  - Preview command can't find build output
  - TypeScript sync errors ("Missing root tsconfig.json")
  - Migration guide for existing projects
  - Common issues and solutions

- **Updated README** with:
  - Link to troubleshooting guide
  - Nx compliance information
  - TypeScript sync behavior explanation
  - Automatic outDir configuration feature

### Migration Notes

**For existing projects (imported before v1.0.6):**

#### 1. To fix preview command:

Add `outDir` to your `astro.config.mjs`:

```javascript
import { defineConfig } from 'astro/config';

export default defineConfig({
  outDir: '../../dist/apps/my-app', // Adjust path based on your project depth
  // ... rest of your config
});
```

Path formula: `{offset-to-workspace-root}/dist/{project-path}`

Examples:

- `apps/my-app/` → `../../dist/apps/my-app`
- `apps/websites/marketing/` → `../../../dist/apps/websites/marketing`
- `projects/blog/` → `../../dist/projects/blog`

#### 2. To fix sync errors:

Add to workspace `nx.json`:

```json
{
  "sync": {
    "disabledTaskSyncGenerators": ["@nx/js:typescript-sync"]
  }
}
```

This prevents Nx TypeScript sync from conflicting with Astro sync.

#### 3. Optional - Add metadata for clarity:

Update your project's `sync` target in `project.json`:

```json
"sync": {
  "executor": "@geekvetica/nx-astro:sync",
  "metadata": {
    "technologies": ["astro"],
    "description": "Generate TypeScript types for Astro Content Collections and modules (via astro sync)"
  }
}
```

**For new projects (v1.0.6+):**

✅ All fixes are applied automatically during project generation/import!

You still need to add the `nx.json` configuration once per workspace:

```json
{
  "sync": {
    "disabledTaskSyncGenerators": ["@nx/js:typescript-sync"]
  }
}
```

### Technical Details

- Follows Tidy First principles: structural changes separated from behavioral changes
- Implements TDD methodology: tests written first (Red), implementation second (Green)
- `modifyAstroConfig()` utility handles both `defineConfig({})` and plain object formats
- Package manager detection used for correct path offset calculation
- No breaking changes to existing functionality

### Breaking Changes

None. Existing projects will continue to work but may need manual updates to benefit from fixes.

---

## 1.0.5 (2025-10-19)

### 🩹 Fixes

- check task fix ([5833518](https://github.com/Geekvetica/nx-astro/commit/5833518))

### ❤️ Thank You

- Paweł Wojciechowski

## 1.0.4 (2025-10-18)

### 🩹 Fixes

- astro check dependencies checking while importing ([65f1153](https://github.com/Geekvetica/nx-astro/commit/65f1153))
- tests timing ([33a5ad0](https://github.com/Geekvetica/nx-astro/commit/33a5ad0))

### ❤️ Thank You

- Paweł Wojciechowski

## [Unreleased]

### Added

- **Monorepo Compatibility**: Auto-generate minimal package.json with @astrojs/\* dependencies during import
  - Creates minimal `package.json` in project directory with only `@astrojs/*` dependencies
  - Extracts dependencies from source project automatically
  - Solves "Only URLs with a scheme in: file, data, and node are supported... Received protocol 'astro:'" error
  - Enables Astro's integration detection in monorepo environments
  - Zero configuration required - works automatically on import

- **Monorepo Compatibility**: Auto-sync @astrojs/\* dependencies before every build
  - Syncs all `@astrojs/*` dependencies from workspace root to project `package.json` before each build
  - Ensures builds always use latest workspace dependency versions
  - Preserves non-`@astrojs/*` dependencies in project
  - Performance optimized - only writes when changes detected (<50ms overhead)
  - Works seamlessly with Nx release workflows
  - Provides clear logging of sync operations

### Changed

- **Import generator**: Now creates minimal `package.json` automatically (step 5.6.5)
  - Extracts all `@astrojs/*` dependencies from source `package.json`
  - Creates minimal file with only required fields and `@astrojs/*` dependencies
  - Logs count of dependencies added to project

- **Build executor**: Now syncs dependencies before build execution (line 38-41)
  - Calls `syncAstrojsDependencies()` before building command string
  - Logs sync results (count or "already in sync")
  - Warns if project `package.json` doesn't exist

### Fixed

- **Monorepo build failures**: Fixed "astro:" protocol error in monorepo environments
  - Root cause: Astro couldn't detect `@astrojs/*` integrations in hoisted dependency environments
  - Solution: Auto-generate and auto-sync project-level `package.json` with `@astrojs/*` dependencies
  - Affects all Astro projects using integrations in Nx monorepos

- **check executor**: Prevents hanging when `@astrojs/check` is not installed
  - Added validation to check if `@astrojs/check` package is installed before running type checking
  - Provides clear error messages with package-manager-specific installation instructions
  - Automatically detects package manager from lock files and `package.json`
  - Shows correct install command for detected package manager (bun, pnpm, yarn, or npm)
  - Resolves issue where Astro CLI would show interactive prompt in CI/non-interactive environments

### Added

- **check executor**: New `autoInstall` option for automatic dependency installation
  - When enabled (`autoInstall: true`), automatically installs `@astrojs/check` if missing
  - Gracefully handles installation failures with helpful error messages
  - Disabled by default to maintain backward compatibility
- **utils**: New `dependency-checker` utility module
  - `isPackageInstalled()`: Checks if a package exists in node_modules
  - `detectPackageManager()`: Detects package manager from lock files and package.json
  - `getInstallCommand()`: Generates correct install command for each package manager

### Technical Details

- Follows Tidy First principles: structural changes separated from behavioral changes
- Implements TDD methodology: tests written first (Red), implementation second (Green), refactored third
- 100% test coverage on new functionality
- No breaking changes to existing functionality

## 1.0.3 (2025-10-18)

### 🩹 Fixes

- bun incompability ([a010227](https://github.com/Geekvetica/nx-astro/commit/a010227))

### ❤️ Thank You

- Paweł Wojciechowski

## 1.0.2 (2025-10-18)

### 🩹 Fixes

- import generator ([78590b6](https://github.com/Geekvetica/nx-astro/commit/78590b6))

### ❤️ Thank You

- Paweł Wojciechowski

## 1.0.1 (2025-10-16)

### 🩹 Fixes

- remove autogenerated files from repo ([32787b9](https://github.com/Geekvetica/nx-astro/commit/32787b9))

### ❤️ Thank You

- Paweł Wojciechowski

# 1.0.0 (2025-10-16)

### 🚀 Features

- import generator ([da768cf](https://github.com/Geekvetica/nx-astro/commit/da768cf))

### 🩹 Fixes

- pipeline ([997e040](https://github.com/Geekvetica/nx-astro/commit/997e040))
- tuning code coverage ([8b43039](https://github.com/Geekvetica/nx-astro/commit/8b43039))

### ❤️ Thank You

- Paweł Wojciechowski

## 0.9.6 (2025-10-14)

### 🩹 Fixes

- hopefully final version fix ([d37a60f](https://github.com/Geekvetica/nx-astro/commit/d37a60f))

### ❤️ Thank You

- Paweł Wojciechowski

## 0.9.5 (2025-10-14)

### 🩹 Fixes

- e2e tests isolation ([f3d0b03](https://github.com/Geekvetica/nx-astro/commit/f3d0b03))

### ❤️ Thank You

- Paweł Wojciechowski

## 0.9.4 (2025-10-14)

### 🩹 Fixes

- release config fixes ([c57af60](https://github.com/Geekvetica/nx-astro/commit/c57af60))

### ❤️ Thank You

- Paweł Wojciechowski

## 0.9.3 (2025-10-14)

### 🩹 Fixes

- release config fixes ([59a11f5](https://github.com/Geekvetica/nx-astro/commit/59a11f5))

### ❤️ Thank You

- Paweł Wojciechowski

## 0.9.2 (2025-10-14)

### 🚀 Features

- automatic publish after release ([0ec70bd](https://github.com/Geekvetica/nx-astro/commit/0ec70bd))

### ❤️ Thank You

- Paweł Wojciechowski

## 0.9.1 (2025-10-14)

### 🚀 Features

- release to npm registry with provenance ([5232eb2](https://github.com/Geekvetica/nx-astro/commit/5232eb2))

### ❤️ Thank You

- Paweł Wojciechowski

## 0.9.0 (2025-10-14)

### 🚀 Features

- fix lint and setup precommit hooks for test and lint ([b4eac7c](https://github.com/Geekvetica/nx-astro/commit/b4eac7c))

### 🩹 Fixes

- pipeline ([fb94af0](https://github.com/Geekvetica/nx-astro/commit/fb94af0))
- pipeline ([40c66af](https://github.com/Geekvetica/nx-astro/commit/40c66af))
- update local registry setup and enhance release process ([4b684c1](https://github.com/Geekvetica/nx-astro/commit/4b684c1))
- e2e tests ([dac3801](https://github.com/Geekvetica/nx-astro/commit/dac3801))
- e2e tests ([1471eeb](https://github.com/Geekvetica/nx-astro/commit/1471eeb))
- update application generator templates and tests for output directory structure ([4229265](https://github.com/Geekvetica/nx-astro/commit/4229265))
- remove test-app and update task outputs to reflect workspace directory structure ([07ce031](https://github.com/Geekvetica/nx-astro/commit/07ce031))
- enhance e2e tests with dependency installation and project graph reset ([2f08ee2](https://github.com/Geekvetica/nx-astro/commit/2f08ee2))
- update e2e tests to reflect dependency hoisting and skip explicit sync test ([65995b7](https://github.com/Geekvetica/nx-astro/commit/65995b7))
- comment out PR labels configuration in dependabot ([7c2ee41](https://github.com/Geekvetica/nx-astro/commit/7c2ee41))

### ❤️ Thank You

- Paweł Wojciechowski
