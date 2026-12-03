import { detectPackageManager } from './dependency-checker';

/**
 * Quotes one executor-added argument (a path or typed option value) for the
 * shell that child_process.exec uses (sh on POSIX, cmd.exe on Windows) so
 * spaces and shell metacharacters stay one literal argument. Simple arguments
 * are left untouched. A value already wrapped in matching quotes (the old
 * workaround for spaces) is unwrapped and quoted again.
 *
 * Windows quoting is best effort: backslashes before a quote or at the end are
 * doubled and `"` becomes `""`, but cmd.exe still expands `%VAR%` inside
 * double quotes.
 */
export function quoteShellArg(
  arg: string,
  platform: NodeJS.Platform = process.platform,
): string {
  const isWindows = platform === 'win32';
  const wrapped = /^(["'])([\s\S]*)\1$/.exec(arg);
  if (wrapped && !wrapped[2].includes(wrapped[1])) {
    arg = wrapped[2];
  }
  const safe = isWindows ? /^[\w@+=:,./\\-]+$/ : /^[\w@+=:,./-]+$/;
  if (safe.test(arg)) {
    return arg;
  }
  if (isWindows) {
    const escaped = arg.replace(/(\\*)"/g, '$1$1""').replace(/(\\+)$/, '$1$1');
    return `"${escaped}"`;
  }
  return `'${arg.replace(/'/g, `'\\''`)}'`;
}

/**
 * Joins the command, the quoted executor-added args and the raw args.
 * rawArgs (additionalArgs) are trusted workspace config and are appended
 * verbatim so existing entries such as '--site https://x' keep being split by
 * the shell.
 */
function joinCommand(
  command: string,
  args: string[],
  rawArgs: string[] = [],
): string {
  return [command, ...args.map((arg) => quoteShellArg(arg)), ...rawArgs].join(
    ' ',
  );
}

/**
 * Returns the command prefix for running node_modules binaries based on package manager
 * @param packageManager - Package manager type ('bun', 'pnpm', 'yarn', 'npm')
 * @returns Array of command prefix parts
 *
 * @example
 * getCommandPrefix('bun')    // ['bunx']
 * getCommandPrefix('pnpm')   // ['pnpm', 'exec']
 * getCommandPrefix('yarn')   // ['yarn']
 * getCommandPrefix('npm')    // ['npx']
 */
export function getCommandPrefix(
  packageManager: 'bun' | 'pnpm' | 'yarn' | 'npm',
): string[] {
  switch (packageManager) {
    case 'bun':
      return ['bunx'];
    case 'pnpm':
      return ['pnpm', 'exec'];
    case 'yarn':
      return ['yarn'];
    case 'npm':
      return ['npx'];
  }
}

/**
 * Builds an Astro command with the appropriate package manager prefix
 * @param subcommand - Astro subcommand (e.g., 'check', 'build', 'dev', 'sync')
 * @param args - Additional arguments for the command
 * @param rootDir - Root directory of the workspace (for package manager detection)
 * @returns Object containing the command executable and arguments array
 *
 * @example
 * buildAstroCommand('check', ['--root', '/path'], '/project')
 * // For Bun: { command: 'bunx', args: ['astro', 'check', '--root', '/path'] }
 * // For pnpm: { command: 'pnpm', args: ['exec', 'astro', 'check', '--root', '/path'] }
 */
export function buildAstroCommand(
  subcommand: string,
  args: string[],
  rootDir: string,
): { command: string; args: string[] } {
  const packageManager = detectPackageManager(rootDir);
  const prefix = getCommandPrefix(packageManager);
  const fullArgs = [...prefix.slice(1), 'astro', subcommand, ...args];

  return {
    command: prefix[0],
    args: fullArgs,
  };
}

/**
 * Builds an Astro command string with the appropriate package manager prefix
 * @param subcommand - Astro subcommand (e.g., 'check', 'build', 'dev', 'sync')
 * @param args - Additional arguments for the command
 * @param rootDir - Root directory of the workspace (for package manager detection)
 * @param rawArgs - Arguments appended verbatim (additionalArgs), not quoted
 * @returns Complete command string ready for execution
 *
 * @example
 * buildAstroCommandString('check', ['--root', '/path'], '/project')
 * // For Bun: 'bunx astro check --root /path'
 * // For pnpm: 'pnpm exec astro check --root /path'
 */
export function buildAstroCommandString(
  subcommand: string,
  args: string[],
  rootDir: string,
  rawArgs: string[] = [],
): string {
  const { command, args: cmdArgs } = buildAstroCommand(
    subcommand,
    args,
    rootDir,
  );
  return joinCommand(command, cmdArgs, rawArgs);
}

/**
 * Builds a command with the appropriate package manager prefix for any binary
 * @param binary - Binary to execute (e.g., 'vitest', 'eslint', 'prettier')
 * @param args - Arguments for the command
 * @param rootDir - Root directory of the workspace (for package manager detection)
 * @returns Object containing the command executable and arguments array
 *
 * @example
 * buildCommand('vitest', ['run', '--coverage'], '/project')
 * // For Bun: { command: 'bunx', args: ['vitest', 'run', '--coverage'] }
 * // For pnpm: { command: 'pnpm', args: ['exec', 'vitest', 'run', '--coverage'] }
 */
export function buildCommand(
  binary: string,
  args: string[],
  rootDir: string,
): { command: string; args: string[] } {
  const packageManager = detectPackageManager(rootDir);
  const prefix = getCommandPrefix(packageManager);
  const fullArgs = [...prefix.slice(1), binary, ...args];

  return {
    command: prefix[0],
    args: fullArgs,
  };
}

/**
 * Builds a command string with the appropriate package manager prefix for any binary
 * @param binary - Binary to execute (e.g., 'vitest', 'eslint', 'prettier')
 * @param args - Arguments for the command
 * @param rootDir - Root directory of the workspace (for package manager detection)
 * @param rawArgs - Arguments appended verbatim (additionalArgs), not quoted
 * @returns Complete command string ready for execution
 *
 * @example
 * buildCommandString('vitest', ['run', '--coverage'], '/project')
 * // For Bun: 'bunx vitest run --coverage'
 * // For pnpm: 'pnpm exec vitest run --coverage'
 */
export function buildCommandString(
  binary: string,
  args: string[],
  rootDir: string,
  rawArgs: string[] = [],
): string {
  const { command, args: cmdArgs } = buildCommand(binary, args, rootDir);
  return joinCommand(command, cmdArgs, rawArgs);
}
