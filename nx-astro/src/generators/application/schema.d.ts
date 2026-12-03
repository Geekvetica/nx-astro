export interface ApplicationGeneratorSchema {
  /**
   * Application name
   */
  name: string;

  /**
   * Directory where the application will be placed (e.g., 'apps/my-app')
   */
  directory?: string;

  /**
   * Tags to add to the project (comma-separated)
   */
  tags?: string;

  /**
   * Import an existing Astro project into the workspace
   * @default false
   */
  importExisting?: boolean;

  /**
   * Starter template to use
   * @default "minimal"
   */
  template?: 'minimal';

  /**
   * Skip formatting files after generation
   * @default false
   */
  skipFormat?: boolean;

  /**
   * Deprecated: this option has no effect. The init generator's
   * `--astroVersion` option chooses the major Astro version.
   * @deprecated has no effect; use the init generator's `--astroVersion`
   * @default "latest"
   */
  astroVersion?: '5' | '6' | '7' | 'latest';
}
