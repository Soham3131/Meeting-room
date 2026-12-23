const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const config = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongodbUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
};

function validateRequiredEnv(requiredKeys = ['mongodbUri', 'jwtSecret']) {
  const keyToEnvName = {
    mongodbUri: 'MONGODB_URI',
    jwtSecret: 'JWT_SECRET',
  };

  const missing = requiredKeys
    .filter((key) => !config[key] || !String(config[key]).trim())
    .map((key) => keyToEnvName[key] || key);

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. Check server/.env.`
    );
  }
}

module.exports = { config, validateRequiredEnv };
