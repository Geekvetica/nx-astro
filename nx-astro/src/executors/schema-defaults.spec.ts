import { readFileSync } from 'fs';
import { join } from 'path';

type SchemaProperty = { default?: unknown };

function readProperties(executor: string): Record<string, SchemaProperty> {
  const schema = JSON.parse(
    readFileSync(join(__dirname, executor, 'schema.json'), 'utf-8'),
  );
  return schema.properties;
}

describe('executor schema defaults', () => {
  describe.each(['build', 'check', 'sync', 'dev', 'preview'])(
    '%s executor',
    (executor) => {
      it('should not default config so Astro finds astro.config.* itself', () => {
        expect(readProperties(executor).config).toBeDefined();
        expect(readProperties(executor).config).not.toHaveProperty('default');
      });
    },
  );

  describe.each(['dev', 'preview'])('%s executor', (executor) => {
    it('should not default port so server.port from astro.config applies', () => {
      expect(readProperties(executor).port).toBeDefined();
      expect(readProperties(executor).port).not.toHaveProperty('default');
    });
  });
});
