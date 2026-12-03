export interface BuildExecutorSchema {
  /**
   * Override the default output directory
   */
  outputPath?: string;

  /**
   * Astro environment mode passed as --mode (for example 'production' or
   * 'staging'). It does not choose static or server output; use `output` in
   * astro.config for that. 'static' and 'server' are still accepted.
   */
  mode?: string;

  /**
   * Enable verbose output
   * @default false
   */
  verbose?: boolean;

  /**
   * Project root path (usually provided by Nx)
   */
  root?: string;

  /**
   * Path to Astro config file. When omitted, Astro finds astro.config.* itself.
   */
  config?: string;

  /**
   * Site URL for absolute URLs
   */
  site?: string;

  /**
   * Base path for deployment
   */
  base?: string;

  /**
   * Generate source maps
   * @deprecated Has no effect and is not passed to Astro.
   * @default false
   */
  sourcemap?: boolean;

  /**
   * Clean output directory before build
   * @deprecated Has no effect and is not passed to Astro.
   * @default true
   */
  clean?: boolean;

  /**
   * Additional CLI arguments to pass to Astro
   */
  additionalArgs?: string[];

  /**
   * Generate package.json and lockfile in the output path
   * @default false
   */
  generatePackageJson?: boolean;

  /**
   * Include devDependencies in generated package.json
   * @default false
   */
  includeDevDependenciesInPackageJson?: boolean;

  /**
   * Skip overrides field in generated package.json
   * @default false
   */
  skipOverrides?: boolean;

  /**
   * Skip packageManager field in generated package.json
   * @default false
   */
  skipPackageManager?: boolean;
}
