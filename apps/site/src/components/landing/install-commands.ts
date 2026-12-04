export const INSTALL_COMMANDS = {
  pnpm: 'pnpm add -Dw @geekvetica/nx-astro',
  npm: 'npm install --save-dev @geekvetica/nx-astro',
  yarn: 'yarn add -D @geekvetica/nx-astro',
} as const;

export type PackageManager = keyof typeof INSTALL_COMMANDS;
