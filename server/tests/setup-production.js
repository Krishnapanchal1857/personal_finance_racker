// Production-mode environment, used to verify what the API does (and does not) reveal when deployed.
process.env.NODE_ENV = 'production';
process.env.MONGODB_URI = process.env.TEST_MONGODB_URI || 'mongodb://127.0.0.1:27555/finance-tracker-test';
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456';
process.env.CLIENT_URL = 'https://app.example.com/'; // trailing slash on purpose
process.env.DISABLE_RATE_LIMIT = 'true';
