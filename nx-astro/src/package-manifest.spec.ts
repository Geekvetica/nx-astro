import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const manifest = JSON.parse(
  readFileSync(join(__dirname, '..', 'package.json'), 'utf-8'),
);

describe('package manifest', () => {
  // https://nx.dev/docs/kb/publish-plugin#list-your-nx-plugin
  it('should meet the requirements of the Nx plugin registry', () => {
    expect(manifest.dependencies['@nx/devkit']).toBeDefined();
    expect(manifest.dependencies.nx).toBeUndefined();
    expect(manifest.peerDependencies.nx).toBeUndefined();
    expect(manifest.repository.url).toBe(
      'git+https://github.com/Geekvetica/nx-astro.git',
    );
  });

  it('should keep @nx/js on the supported Nx range of @nx/devkit', () => {
    expect(manifest.dependencies['@nx/js']).toBe(
      manifest.dependencies['@nx/devkit'],
    );
  });
});
