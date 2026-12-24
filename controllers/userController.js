// Module 5: Interactions & Admin
// Staff account management. Every route here is admin only.
const User = require('../models/User');

// True when the admin is acting on their own account.
function isSelf(req) {
  return req.user._id.equals(req.params.id);
}

// GET /api/users
async function getUsers(req, res) {
  // The password is left out automatically (select: false in the schema).
  const users = await User.find().sort({ createdAt: 1 });
  res.json({ users });
}

// PATCH /api/users/:id/role
async function changeRole(req, res) {
  // Self-protection: an admin cannot lock themselves out.
  if (isSelf(req)) {
    return res.status(400).json({ message: 'You cannot change your own role' });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { role: req.body.role },
    { returnDocument: 'after', runValidators: true }
  );
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user });
}

// PATCH /api/users/:id/status
async function changeStatus(req, res) {
  if (isSelf(req)) {
    return res.status(400).json({ message: 'You cannot disable your own account' });
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: req.body.isActive },
    { returnDocument: 'after', runValidators: true }
  );
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ user });
}

// DELETE /api/users/:id
async function deleteUser(req, res) {
  if (isSelf(req)) {
    return res.status(400).json({ message: 'You cannot delete your own account' });
  }

  const user = await User.findByIdAndDelete(req.params.id);
  if (!user) return res.status(404).json({ message: 'User not found' });
  res.json({ message: 'User deleted' });
}

module.exports = { getUsers, changeRole, changeStatus, deleteUser };
