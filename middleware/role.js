// Module 3: Middleware & Security
// Authorization: checks what the logged-in user is allowed to do.
// Always placed after protect, because it needs req.user.
//
// authorize('admin') returns a middleware function that remembers the
// allowed roles (a closure).
function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'You do not have permission to do this' });
    }
    next();
  };
}

module.exports = { authorize };
