const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { config } = require('../config/env');
const { AppError } = require('../utils/errors');

async function login({ email, password }) {
  if (typeof email !== 'string' || typeof password !== 'string') {
    throw new AppError(400, 'Email and password are required');
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !password) {
    throw new AppError(400, 'Email and password are required');
  }

  const user = await User.findOne({ email: normalizedEmail })
    .select('+passwordHash')
    .populate('organisationId', 'name slug');

  if (!user || !user.organisationId) {
    throw new AppError(401, 'Invalid email or password');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError(401, 'Invalid email or password');
  }

  const token = jwt.sign(
    {
      sub: user._id.toString(),
      orgId: user.organisationId._id.toString(),
      role: user.role,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );

  return {
    token,
    user: {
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
    },
  };
}

module.exports = { login };
