// Module 2: Authentication
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Creates a signed login token holding the user's id and role.
function createToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '1d',
  });
}

// The user details that are safe to send back. The password is never included.
function publicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role };
}

// POST /api/auth/register
async function register(req, res) {
  // Only these three fields are read, so a "role" sent in the body is ignored.
  const { name, email, password } = req.body;

  if (await User.exists({ email: email.toLowerCase() })) {
    return res.status(409).json({ message: 'Email is already registered' });
  }

  // The first account ever created becomes the admin; all later ones are staff.
  const isFirstUser = (await User.countDocuments()) === 0;

  // User.create runs the pre-save hook, which hashes the password.
  const user = await User.create({
    name,
    email,
    password,
    role: isFirstUser ? 'admin' : 'staff',
  });

  res.status(201).json({ token: createToken(user), user: publicUser(user) });
}

// POST /api/auth/login
async function login(req, res) {
  const { email, password } = req.body;

  // The password is hidden by default, so ask for it here only.
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  // One message for both cases, so nobody can tell which emails have accounts.
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }

  if (!user.isActive) {
    return res.status(401).json({ message: 'This account has been disabled' });
  }

  res.json({ token: createToken(user), user: publicUser(user) });
}

// GET /api/auth/me
function getMe(req, res) {
  // The protect middleware has already loaded the user.
  res.json({ user: publicUser(req.user) });
}

module.exports = { register, login, getMe };
