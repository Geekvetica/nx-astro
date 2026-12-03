export interface TestExecutorSchema {
  testPathPattern?: string;
  watch?: boolean;
  coverage?: boolean;
  ci?: boolean;
  root?: string;
  config?: string;
  reporter?: string;
  /** @deprecated Has no effect: run mode is the default and watch still wins. */
  run?: boolean;
  verbose?: boolean;
  additionalArgs?: string[];
}
