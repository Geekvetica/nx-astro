# Monorepo Compatibility Guide

This guide explains how nx-astro automatically solves compatibility issues when running Astro projects in Nx monorepo environments.

## Table of Contents

- [The Problem](#the-problem)
- [The Solution](#the-solution)
- [How It Works](#how-it-works)
- [Technical Details](#technical-details)
- [Troubleshooting](#troubleshooting)
- [Examples](#examples)

## The Problem

### What Error You'll See

When running Astro projects in Nx monorepos without proper configuration, you'll encounter this error during build:

```
Only URLs with a scheme in: file, data, and node are supported by the default module loader.
Received protocol 'astro:'
```

### Why It Happens

Astro uses built-in heuristics to detect integration packages (like `@astrojs/react`, `@astrojs/sitemap`, etc.). These heuristics look for `@astrojs/*` packages in the project's `package.json` file.

In monorepo environments:

1. Dependencies are typically hoisted to the workspace root `package.json`
2. Individual project directories may not have their own `package.json`
3. Astro's integration detection fails because it can't find `@astrojs/*` packages locally
4. The build process fails when trying to load integrations with the `astro:` protocol

### When It Occurs

This issue occurs when:

- Running `nx build` on an Astro project with integrations
- The project uses any `@astrojs/*` integration packages
- Dependencies are managed at the workspace root (standard Nx practice)
- The project doesn't have a local `package.json` with `@astrojs/*` dependencies

## The Solution

The nx-astro plugin provides **automatic, zero-configuration dependency management** through two complementary features that work together seamlessly:

### 1. Auto-Generate Minimal package.json (On Import)

When you import an Astro project, the plugin automatically creates a minimal `package.json` containing only `astro` and `@astrojs/*` dependencies. All of the project's dependencies are added to the workspace root `package.json`.

### 2. Auto-Sync Dependencies (Before Every Build)

Before each build, the plugin automatically syncs `astro` and `@astrojs/*` dependencies from the workspace root to ensure the project always has the latest versions.

### Why This Works

- Astro's integration detection finds `@astrojs/*` packages in the project's local `package.json`
- Dependencies are automatically kept in sync with the workspace root
- No manual maintenance required
- Works seamlessly with Nx release and version management workflows

## How It Works

### On Project Import

When you run:

```bash
nx g @geekvetica/nx-astro:import --source=../my-astro-app --name=my-app
```

The import generator:

1. Reads your source project's `package.json`
2. Extracts `astro` and all dependencies starting with `@astrojs/` (from both `dependencies` and `devDependencies`)
3. Creates a minimal `package.json` in the project directory:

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

4. Adds all of the source's dependencies to the workspace root `package.json`, then replaces the project's `astro` and `@astrojs/*` entries with the workspace root's whole Astro set, so the project also lists every other `@astrojs/*` package of the workspace, and a root version that is newer than the source's stays. The first build then leaves the file unchanged.
5. Logs the number of dependencies added

**Location**: `nx-astro/src/generators/import/utils/create-minimal-package-json.ts`

### On Every Build

When you run:

```bash
nx build my-app
```

The build executor:

1. Calls `syncAstrojsDependencies()` before building the command
2. Reads workspace root `package.json`
3. Extracts `astro` and all `@astrojs/*` dependencies (from both `dependencies` and `devDependencies`)
4. Compares with current project `package.json`
5. Updates only if changes detected (performance optimization)
6. Logs sync results:
   - `"Synced X Astro-related dependencies to apps/my-app/package.json"` (if updated)
   - `"Astro-related dependencies already in sync for apps/my-app/package.json"` (if no changes)

**Location**: `nx-astro/src/utils/sync-astrojs-deps.ts`

### What Gets Synced

**Only `astro` and `@astrojs/*` packages** are managed by the sync mechanism:

- `astro`
- `@astrojs/react`
- `@astrojs/vue`
- `@astrojs/svelte`
- `@astrojs/sitemap`
- `@astrojs/check`
- And any other `@astrojs/*` packages

**All other dependencies** in your project `package.json` are preserved unchanged.

The sync only runs in the build executor, not in `dev` or `sync`, and it skips with a warning when the project has no `package.json`.

### Performance

- **Build time impact**: None (sync already completes before build starts)
- **Filesystem writes**: Only when dependencies actually change
- **Network calls**: None (reads from local filesystem)

## Technical Details

### Architecture

```
┌─────────────────────────────────────────┐
│  Workspace Root package.json            │
│  {                                      │
│    "dependencies": {                    │
│      "astro": "^5.0.0",                │
│      "@astrojs/react": "^3.0.0",       │
│      "react": "^18.0.0",               │
│      ...                                │
│    }                                    │
│  }                                      │
└────────────┬────────────────────────────┘
             │
             │ Sync (before build)
             │
             ▼
┌─────────────────────────────────────────┐
│  Project package.json                   │
│  apps/my-app/package.json               │
│  {                                      │
│    "name": "my-app",                    │
│    "dependencies": {                    │
│      "@astrojs/react": "^3.0.0" ◄─────┐│
│    }                                   ││
│  }                                     ││
└────────────────────────────────────────┘│
             │                            │
             │ Astro build reads          │
             ▼                            │
┌─────────────────────────────────────────┐
│  Astro Integration Detection            │
│  ✓ Found @astrojs/react ───────────────┘
│  ✓ Integration loaded successfully      │
│  ✓ Build proceeds                       │
└─────────────────────────────────────────┘
```

### Implementation Details

**createMinimalPackageJson** (`create-minimal-package-json.ts`):

- Reads source `package.json` from filesystem (not from Nx tree)
- Uses `extractAstrojsDependencies()` helper to filter `astro` and `@astrojs/*` packages
- Writes minimal JSON structure to Nx tree

**syncAstrojsDependencies** (`sync-astrojs-deps.ts`):

- Runs synchronously before build command construction
- Reads from filesystem (not Nx tree - runs during execution)
- Uses `areAstrojsDepsEqual()` for change detection
- Preserves non-Astro dependencies via `removeAstrojsDependencies()`

### Why package.json Must Exist Before Build

**Critical Nx Limitation**: Nx processes the project graph before any executor runs. The project graph reads `package.json` files to understand dependencies between projects.

**This means**:

- ✅ `package.json` can be created during import (generator phase)
- ✅ `package.json` can be updated during build (executor phase)
- ❌ `package.json` CANNOT be created during build (too late for Nx graph)

**For new imports**: The generator creates the file automatically.

**For existing projects**: You must create the file manually before the first build.

### E2E Testing Validation

The feature was validated with real-world testing using the `geekvetica-page` project:

- **Project**: Astro site with 2 `@astrojs/*` integrations
- **Result**: Zero errors, successful production build
- **Logs**: Clean sync output confirming dependency management

## Troubleshooting

### Issue: Build fails with "astro:" protocol error

**Symptoms:**

```
Error: Only URLs with a scheme in: file, data, and node are supported
Received protocol 'astro:'
```

**Diagnosis:**

Your project doesn't have a `package.json` file with `@astrojs/*` dependencies.

**Solution:**

1. Check if `package.json` exists:

```bash
ls apps/my-app/package.json
```

2. If missing, create manually:

```bash
cat > apps/my-app/package.json <<EOF
{
  "name": "my-app",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "dependencies": {}
}
EOF
```

3. Run build to auto-populate dependencies:

```bash
nx build my-app
```

### Issue: Dependencies not syncing

**Symptoms:**

Build logs don't show sync messages, or builds fail after updating workspace dependencies.

**Diagnosis:**

Check the build logs - you should see one of these messages:

```
Synced X Astro-related dependencies to apps/my-app/package.json
```

or

```
Astro-related dependencies already in sync for apps/my-app/package.json
```

**Solution:**

1. Verify workspace root has `astro` and `@astrojs/*` dependencies:

```bash
cat package.json | grep "@astrojs/"
```

2. Verify project has `package.json`:

```bash
cat apps/my-app/package.json
```

3. Run build with verbose logging:

```bash
nx build my-app --verbose
```

4. Check for warning messages:

```
package.json not found at apps/my-app/package.json. Skipping sync.
```

### Issue: Wrong versions being synced

**Symptoms:**

Project `package.json` has different versions than expected.

**Diagnosis:**

The sync always uses versions from workspace root `package.json`.

**Solution:**

1. Check workspace root dependencies:

```bash
cat package.json | jq '.dependencies + .devDependencies | with_entries(select(.key | startswith("@astrojs/")))'
```

2. Update workspace dependencies:

```bash
bun add @astrojs/react@latest
```

3. Rebuild to sync new versions:

```bash
nx build my-app
```

### Issue: Build successful but integration not working

**Symptoms:**

Build completes without errors, but integration features don't work at runtime.

**Diagnosis:**

The integration may not be properly configured in `astro.config.mjs`.

**Solution:**

1. Verify `package.json` has the integration:

```bash
cat apps/my-app/package.json | grep "@astrojs/react"
```

2. Verify `astro.config.mjs` includes the integration:

```javascript
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  integrations: [react()],
});
```

3. Rebuild:

```bash
nx build my-app
```

### Manual Verification

To manually verify the sync is working:

```bash
# 1. Check workspace root dependencies
echo "Workspace @astrojs/* dependencies:"
cat package.json | jq '.dependencies + .devDependencies | with_entries(select(.key | startswith("@astrojs/")))'

# 2. Check project dependencies before build
echo "Project @astrojs/* dependencies (before):"
cat apps/my-app/package.json | jq '.dependencies | with_entries(select(.key | startswith("@astrojs/")))'

# 3. Run build and watch logs
nx build my-app

# 4. Check project dependencies after build
echo "Project @astrojs/* dependencies (after):"
cat apps/my-app/package.json | jq '.dependencies | with_entries(select(.key | startswith("@astrojs/")))'
```

## Examples

### Example 1: Fresh Import

Import a new Astro project with React integration:

```bash
# Source project package.json has:
# {
#   "dependencies": {
#     "@astrojs/react": "^3.0.0",
#     "astro": "^5.0.0",
#     "react": "^18.0.0",
#     "react-dom": "^18.0.0"
#   }
# }

# Import the project
nx g @geekvetica/nx-astro:import --source=../my-react-app --name=my-app

# Generated apps/my-app/package.json:
# {
#   "name": "my-app",
#   "version": "0.1.0",
#   "private": true,
#   "type": "module",
#   "dependencies": {
#     "astro": "^5.0.0",
#     "@astrojs/react": "^3.0.0"
#   }
# }

# Build works immediately (the workspace root already has the same versions)
nx build my-app
# Output: "Astro-related dependencies already in sync for apps/my-app/package.json"
```

### Example 2: Multiple Integrations

Project with multiple `@astrojs/*` integrations:

```bash
# Workspace root package.json:
# {
#   "dependencies": {
#     "astro": "^5.0.0",
#     "@astrojs/react": "^3.0.0",
#     "@astrojs/sitemap": "^3.0.0"
#   }
# }

# After import, project package.json contains them too:
# {
#   "name": "marketing-site",
#   "dependencies": {
#     "astro": "^5.0.0",
#     "@astrojs/react": "^3.0.0",
#     "@astrojs/sitemap": "^3.0.0"
#   }
# }

nx build marketing-site
# Output: "Astro-related dependencies already in sync for apps/marketing-site/package.json"
```

### Example 3: Updating Dependencies

Update workspace dependencies and rebuild:

```bash
# Update React integration in workspace
bun add @astrojs/react@latest
# Updated: @astrojs/react from ^3.0.0 to ^3.1.0

# Build automatically syncs new version
nx build my-app
# Output: "Synced 2 Astro-related dependencies to apps/my-app/package.json"

# Verify new version
cat apps/my-app/package.json | jq '.dependencies["@astrojs/react"]'
# Output: "^3.1.0"
```

### Example 4: Adding New Integration

Add a new integration to workspace and rebuild:

```bash
# Add new integration to workspace
bun add @astrojs/sitemap

# Edit apps/my-app/astro.config.mjs: import the integration and add it to the
# existing defineConfig call
#   import sitemap from '@astrojs/sitemap';
#   export default defineConfig({ integrations: [react(), sitemap()] });

# Build automatically syncs new integration
nx build my-app
# Output: "Synced 3 Astro-related dependencies to apps/my-app/package.json"

# Verify
cat apps/my-app/package.json | jq '.dependencies'
# Output:
# {
#   "astro": "^5.0.0",
#   "@astrojs/react": "^3.0.0",
#   "@astrojs/sitemap": "^3.0.0"
# }
```

### Example 5: Nx Release Workflow

Using Nx release with automatic dependency sync:

```bash
# Update dependencies for release
bun add @astrojs/react@latest @astrojs/sitemap@latest

# Create release
nx release minor

# Build all affected projects (dependencies auto-sync)
nx affected -t build
# Each project logs: "Synced X Astro-related dependencies to ..."

# All projects now use latest versions automatically
```

### Example 6: Migrating Existing Project

For projects imported before this feature existed:

```bash
# Project imported before v1.0.8 - no package.json
ls apps/legacy-app/package.json
# Error: No such file or directory

# Build fails with astro: protocol error
nx build legacy-app
# Error: Only URLs with a scheme in: file, data, and node are supported

# Solution: Create minimal package.json
cat > apps/legacy-app/package.json <<EOF
{
  "name": "legacy-app",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "dependencies": {}
}
EOF

# First build auto-populates dependencies
nx build legacy-app
# Output: "Synced 3 Astro-related dependencies to apps/legacy-app/package.json"

# Subsequent builds are fast
nx build legacy-app
# Output: "Astro-related dependencies already in sync for apps/legacy-app/package.json"
```

## Benefits Summary

### For Developers

- **Zero Configuration**: Works automatically - no setup required
- **Zero Maintenance**: Dependencies sync automatically - no manual updates
- **Instant Gratification**: Import a project and build immediately works
- **Clear Feedback**: Logs show exactly what's happening with dependencies

### For Teams

- **Consistent Builds**: Everyone gets the same dependency versions
- **Simplified Workflows**: No documentation needed for dependency management
- **Reduced Errors**: Eliminates entire class of build failures
- **Better DX**: Focus on features, not dependency issues

### For CI/CD

- **Reliable Builds**: No random failures due to missing dependencies
- **Less Debugging**: Clear logs make issues easy to diagnose
- **Works Everywhere**: No environment-specific configuration

## Related Documentation

- [Import Generator](./generators.md#import-generator) - Details on importing Astro projects
- [Build Executor](./executors.md#build-executor) - Build executor configuration and options
- [Troubleshooting Guide](./troubleshooting.md) - Solutions for common issues
- [Architecture](./architecture.md) - Plugin architecture and design decisions

## Version Information

- **Introduced in**: v1.0.8 (unreleased)
- **Requires**: Nx 22.x, 23.x, or 24.x; Astro 5.x, 6.x, or 7.x
- **Breaking Changes**: None
- **Migration Required**: Manual for projects imported before v1.0.8

## Support

If you encounter issues not covered in this guide:

1. Check the [Troubleshooting section](#troubleshooting) above
2. Review [GitHub Issues](https://github.com/geekvetica/nx-astro/issues) for similar problems
3. Enable verbose logging: `nx build my-app --verbose`
4. Create a new issue with:
   - Your `package.json` (workspace root)
   - Your project's `package.json`
   - Full build output with `--verbose`
   - Nx version: `nx --version`
   - Plugin version: `cat package.json | jq '.devDependencies["@geekvetica/nx-astro"]'`

---

Made with ❤️ by Geekvetica Paweł Wojciechowski
