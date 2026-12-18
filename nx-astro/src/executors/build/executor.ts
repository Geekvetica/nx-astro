import { ExecutorContext, detectPackageManager, logger } from '@nx/devkit';
import { createLockFile, createPackageJson, getLockFileName } from '@nx/js';
import { exec } from 'child_process';
import { promisify } from 'util';
import { mkdirSync, readFileSync, writeFileSync } from 'fs';
import * as path from 'path';
import { BuildExecutorSchema } from './schema';
import { buildAstroCommandString } from '../../utils/command-builder';
import { syncAstrojsDependencies } from '../../utils/sync-astrojs-deps';
import { parseAstroConfig } from '../../utils/astro-config-parser';

const execAsync = promisify(exec);

export interface BuildExecutorOutput {
  success: boolean;
  error?: string;
}

// The files Astro looks for, in its own order, when --config is not given
const ASTRO_CONFIG_FILES = [
  'astro.config.mjs',
  'astro.config.js',
  'astro.config.ts',
  'astro.config.mts',
  'astro.config.cjs',
  'astro.config.cts',
];

/**
 * Reads outDir from the Astro config file as Astro would find it.
 * Returns undefined when there is no config file or outDir is not a string literal.
 */
function readAstroOutDir(
  projectRoot: string,
  configFile?: string,
): string | undefined {
  const candidates = configFile ? [configFile] : ASTRO_CONFIG_FILES;
  for (const candidate of candidates) {
    let content: string;
    try {
      // Astro joins --config to the project root, even an absolute path
      content = readFileSync(path.join(projectRoot, candidate), 'utf-8');
    } catch {
      continue;
    }
    return parseAstroConfig(content).outDir;
  }
  return undefined;
}

/**
 * Resolves the directory Astro writes the build to: outputPath when given,
 * else outDir from the Astro config, else Astro's default dist.
 */
function resolveBuildOutputPath(
  projectRoot: string,
  outputPath?: string,
  configFile?: string,
): string {
  const astroOutputPath =
    outputPath || readAstroOutDir(projectRoot, configFile) || 'dist';
  return path.isAbsolute(astroOutputPath)
    ? astroOutputPath
    : path.resolve(projectRoot, astroOutputPath);
}

export default async function buildExecutor(
  options: BuildExecutorSchema,
  context: ExecutorContext,
): Promise<BuildExecutorOutput> {
  try {
    // Get project configuration
    const projectName = context.projectName;
    if (!projectName) {
      throw new Error('Project name is not defined in executor context');
    }

    const projectConfig =
      context.projectsConfigurations?.projects?.[projectName];
    if (!projectConfig) {
      throw new Error(`Project configuration not found for ${projectName}`);
    }

    // Determine project root
    const projectRoot =
      options.root || path.join(context.root, projectConfig.root);

    // Sync @astrojs/* dependencies before build
    syncAstrojsDependencies(options.root || projectConfig.root, context.root);

    // Build the command arguments (exclude 'astro' and 'build')
    const commandArgs: string[] = [];

    // Add root flag
    commandArgs.push('--root', projectRoot);

    // Add optional flags
    if (options.outputPath) {
      commandArgs.push('--outDir', options.outputPath);
    }

    if (options.mode) {
      commandArgs.push('--mode', options.mode);
    }

    if (options.verbose) {
      commandArgs.push('--verbose');
    }

    if (options.site) {
      commandArgs.push('--site', options.site);
    }

    if (options.base) {
      commandArgs.push('--base', options.base);
    }

    if (options.config) {
      commandArgs.push('--config', options.config);
    }

    // Build command string with package manager prefix
    const commandString = buildAstroCommandString(
      'build',
      commandArgs,
      context.root,
      options.additionalArgs ?? [],
    );
    logger.info(`Executing: ${commandString}`);

    // Execute the build command
    const { stdout, stderr } = await execAsync(commandString, {
      cwd: context.root,
      env: process.env,
      // The 1 MiB default makes verbose commands fail
      maxBuffer: Infinity,
    });

    if (stdout) {
      logger.info(stdout);
    }

    if (stderr) {
      logger.warn(stderr);
    }

    logger.info('Build completed successfully');

    if (options.generatePackageJson) {
      const resolvedOutputPath = resolveBuildOutputPath(
        projectRoot,
        options.outputPath,
        options.config,
      );
      const packageJson = createPackageJson(projectName, context.projectGraph, {
        target: context.targetName,
        root: context.root,
        isProduction: !options.includeDevDependenciesInPackageJson,
        skipOverrides: options.skipOverrides,
        skipPackageManager: options.skipPackageManager,
      });
      const packageManager = detectPackageManager(context.root);
      const lockFileName = getLockFileName(packageManager);
      const lockFile = createLockFile(
        packageJson,
        context.projectGraph,
        packageManager,
      );

      mkdirSync(resolvedOutputPath, { recursive: true });

      writeFileSync(
        path.join(resolvedOutputPath, 'package.json'),
        `${JSON.stringify(packageJson, null, 2)}\n`,
        {
          encoding: 'utf-8',
        },
      );
      if (packageManager !== 'bun' && lockFile) {
        writeFileSync(path.join(resolvedOutputPath, lockFileName), lockFile, {
          encoding: 'utf-8',
        });
      }
    }

    return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    logger.error(`Build failed: ${errorMessage}`);

    return {
      success: false,
      error: errorMessage,
    };
  }
}
