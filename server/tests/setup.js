// Must be imported before the app so config/env.js sees these values.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27555/finance-tracker-test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.DISABLE_RATE_LIMIT = 'true'; // suites that exercise the limiters use their own setup file
