import { config } from 'dotenv';

config();

process.env.NODE_ENV = 'test';
process.env.DB_NAME = process.env.TEST_DB_NAME ?? 'servernest_test';

if (!process.env.AUTH_JWT_SECRET || process.env.AUTH_JWT_SECRET.length < 32) {
    process.env.AUTH_JWT_SECRET = 'test-secret-key-with-at-least-32-characters!!';
}
