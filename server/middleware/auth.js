const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { config } = require('../config/env');
const { AppError } = require('../utils/errors');

async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError(401, 'Authentication token is missing');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError(401, 'Authentication token is missing');
    }

    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new AppError(401, 'Authentication token has expired');
      }
      throw new AppError(401, 'Invalid authentication token');
    }

    if (!payload || !payload.sub) {
      throw new AppError(401, 'Invalid authentication token');
    }

    // Always re-load user from DB and derive organisation & role from persisted record.
    // Never trust organisationId or role from the client request.
    const user = await User.findById(payload.sub).populate(
      'organisationId',
      'name slug'
    );

    if (!user || !user.organisationId) {
      throw new AppError(401, 'User account no longer exists');
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
      organisationId: user.organisationId._id.toString(),
      organisation: {
        id: user.organisationId._id.toString(),
        name: user.organisationId.name,
        slug: user.organisationId.slug,
      },
    };

    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { authenticate };
