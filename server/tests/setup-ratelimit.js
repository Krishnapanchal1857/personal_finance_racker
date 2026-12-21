// Same as setup.js but with the rate limiters ENABLED and small limits so they can be exercised quickly.
process.env.NODE_ENV = 'test';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27555/finance-tracker-test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.DISABLE_RATE_LIMIT = 'false';
process.env.AUTH_RATE_LIMIT = '5';
process.env.API_RATE_LIMIT = '15';
