export interface PreviewExecutorSchema {
  /**
   * Preview server port. When omitted, Astro uses server.port from astro.config, else 4321.
   */
  port?: number;

  /**
   * Host address to bind the server to
   * @default "localhost"
   */
  host?: string | boolean;

  /**
   * Project root path (usually provided by Nx)
   */
  root?: string;

  /**
   * Path to Astro config file. When omitted, Astro finds astro.config.* itself.
   */
  config?: string;

  /**
   * Output directory to serve
   */
  outputPath?: string;

  /**
   * Site URL for absolute URLs
   */
  site?: string;

  /**
   * Base path for deployment
   */
  base?: string;

  /**
   * Enable verbose output
   * @default false
   */
  verbose?: boolean;

  /**
   * Open browser on server start
   * @default false
   */
  open?: string | boolean;

  /**
   * Additional CLI arguments to pass to Astro
   */
  additionalArgs?: string[];
}
