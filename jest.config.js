export default {
  preset: 'ts-jest/presets/default-esm',
  testEnvironment: 'node',
  testMatch: ['**/__tests__/**/*.test.ts'],
  moduleNameMapper: {
    '^@shared/(.*)$': '<rootDir>/shared/$1'
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      useESM: true,
    }]
  },
  extensionsToTreatAsEsm: ['.ts'],
  verbose: true,
  errorOnDeprecated: false,
  reporters: [
    'default',
    ['jest-summary-reporter', {
      'failuresOnly': false,
      'includeStacktrace': false,
      'showSummary': true,
      'showTestSummary': true,
      'showFailureSummary': true,
      'showErrorSummary': true,
      'showStacktrace': false,
      'showErrorMessage': true,
      'showErrorDetail': false,
    }]
  ],
  // colors: true,
  displayName: {
    name: 'WASSERMAN-DB',
    color: 'blue',
  },
};
