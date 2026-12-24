// Module 3: Middleware & Security
// Authentication: finds out who is making the request.
const jwt = require('jsonwebtoken');
const User = require('../models/User');

async function protect(req, res, next) {
  // Expected header:  Authorization: Bearer <token>
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Not authorized, no token' });
  }
  const token = header.slice('Bearer '.length);

  let payload;
  try {
    // Checks the signature and the expiry date. Throws if either is wrong.
    payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return res.status(401).json({ message: 'Not authorized, token is invalid or expired' });
  }

  // Load the user again on every request, so a deleted or disabled account
  // loses access at once even though its token has not expired yet.
  const user = await User.findById(payload.id);
  if (!user || !user.isActive) {
    return res.status(401).json({ message: 'Not authorized, account is not active' });
  }

  // Later middleware and controllers read the user from here.
  req.user = user;
  next();
}

module.exports = { protect };
