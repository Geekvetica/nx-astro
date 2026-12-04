/** Shiki themes with the mockup's syntax roles, one per docs theme. */
function codeTheme(name, type, color) {
  return {
    name,
    type,
    colors: {
      'editor.background': color.background,
      'editor.foreground': color.text,
    },
    settings: [
      { settings: { foreground: color.text } },
      {
        scope: ['comment', 'punctuation.definition.comment'],
        settings: { foreground: color.comment },
      },
      {
        scope: ['string', 'constant.numeric', 'constant.language'],
        settings: { foreground: color.string },
      },
      {
        scope: [
          'keyword',
          'storage',
          'entity.name.tag',
          'entity.name.function',
        ],
        settings: { foreground: color.keyword },
      },
      {
        scope: [
          'support.type.property-name',
          'meta.object-literal.key',
          'entity.other.attribute-name',
          'variable.other.property',
        ],
        settings: { foreground: color.property },
      },
    ],
  };
}

export const codeThemes = [
  codeTheme('nx-astro-dark', 'dark', {
    background: '#070d1c',
    text: '#dae2fd',
    comment: '#97a0b8',
    string: '#ffb95f',
    keyword: '#ddb7ff',
    property: '#c0c1ff',
  }),
  codeTheme('nx-astro-light', 'light', {
    background: '#fbfbfe',
    text: '#0f172a',
    comment: '#566275',
    string: '#9a4508',
    keyword: '#6d28d9',
    property: '#6b38d4',
  }),
];
