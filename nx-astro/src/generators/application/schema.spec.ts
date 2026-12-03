import { readFileSync } from 'fs';
import { join } from 'path';

interface SchemaProperty {
  type: string;
  description?: string;
  enum?: string[];
  default?: string;
  'x-prompt'?: unknown;
  'x-deprecated'?: string;
}

const schema: { properties: Record<string, SchemaProperty> } = JSON.parse(
  readFileSync(join(__dirname, 'schema.json'), 'utf-8'),
);

describe('application schema.json', () => {
  describe('template', () => {
    it('should only offer the minimal template', () => {
      expect(schema.properties['template'].enum).toEqual(['minimal']);
      expect(schema.properties['template'].default).toBe('minimal');
    });

    it('should not prompt for a template', () => {
      expect(schema.properties['template']).not.toHaveProperty('x-prompt');
    });
  });

  describe('astroVersion', () => {
    it('should still be accepted', () => {
      expect(schema.properties['astroVersion'].enum).toEqual([
        '5',
        '6',
        '7',
        'latest',
      ]);
    });

    it('should be marked as deprecated', () => {
      expect(schema.properties['astroVersion']['x-deprecated']).toEqual(
        expect.stringContaining('no effect'),
      );
    });

    it('should explain that the init generator chooses the major', () => {
      const { description } = schema.properties['astroVersion'];

      expect(description).toContain('no effect');
      expect(description).toContain('init generator');
      expect(description).toContain('--astroVersion');
    });
  });
});
