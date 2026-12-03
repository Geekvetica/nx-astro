import { readFileSync } from 'fs';
import { join } from 'path';

const schema = JSON.parse(
  readFileSync(join(__dirname, 'schema.json'), 'utf-8'),
);

describe('build executor schema', () => {
  it.each(['sourcemap', 'clean'])(
    'should mark %s as deprecated because it has no effect',
    (option) => {
      expect(schema.properties[option]['x-deprecated']).toEqual(
        expect.stringContaining('no effect'),
      );
    },
  );

  it('should accept any Astro environment mode, not only static and server', () => {
    expect(schema.properties.mode.type).toBe('string');
    expect(schema.properties.mode).not.toHaveProperty('enum');
    expect(schema.properties.mode.description).toMatch(/environment mode/i);
  });
});
