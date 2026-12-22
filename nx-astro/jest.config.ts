module.exports = {
  displayName: 'nx-astro',
  preset: '../jest.preset.js',
  testEnvironment: '<rootDir>/test-environment.ts',
  transform: {
    '^.+\\.[tj]s$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.spec.json' }],
  },
  moduleFileExtensions: ['ts', 'js', 'html'],
  setupFilesAfterEnv: ['<rootDir>/test-setup.ts'],
  coverageDirectory: '../coverage/nx-astro',
};
