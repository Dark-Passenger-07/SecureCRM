// Module 3: Middleware & Security
// Input rules for every route, plus the function that reports the errors.
const { body, param, query, validationResult } = require('express-validator');

// Placed after a list of rules. Stops the request with 400 if any rule failed.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const errors = result
    .array({ onlyFirstError: true })
    .map((e) => ({ field: e.path, message: e.msg }));
  res.status(400).json({ message: 'Validation failed', errors });
}

// ---------- Small building blocks ----------

// isString comes first: it blocks objects such as { "$gt": "" }, which could
// otherwise change the meaning of a MongoDB query (NoSQL injection).
const requiredText = (field, label) =>
  body(field)
    .isString().withMessage(`${label} is required`).bail()
    .trim()
    .notEmpty().withMessage(`${label} is required`);

const optionalText = (field, label) =>
  body(field).optional().isString().withMessage(`${label} must be text`).bail().trim();

const email = () =>
  body('email')
    .isString().withMessage('Email is required').bail()
    .trim()
    .isEmail().withMessage('Email is not valid');

// ---------- Rules used by the routes ----------

const idRule = [param('id').isMongoId().withMessage('Invalid id')];

const registerRules = [
  requiredText('name', 'Name'),
  email(),
  body('password')
    .isString().withMessage('Password is required').bail()
    // bcrypt only uses the first 72 bytes, so very long passwords are refused.
    .isLength({ min: 6, max: 72 })
    .withMessage('Password must be 6 to 72 characters'),
];

const loginRules = [
  email(),
  body('password').isString().notEmpty().withMessage('Password is required'),
];

const customerExtras = [
  body('email')
    .optional({ values: 'falsy' })
    .isString().withMessage('Email is not valid').bail()
    .trim()
    .isEmail().withMessage('Email is not valid'),
  optionalText('address', 'Address'),
  optionalText('company', 'Company'),
  optionalText('notes', 'Notes'),
  body('status')
    .optional()
    .isIn(['lead', 'active', 'inactive'])
    .withMessage('Status must be lead, active or inactive'),
];

const createCustomerRules = [
  requiredText('name', 'Name'),
  requiredText('phone', 'Phone'),
  ...customerExtras,
];

// On update every field is optional, but name and phone cannot be blanked.
const updateCustomerRules = [
  requiredText('name', 'Name').optional(),
  requiredText('phone', 'Phone').optional(),
  ...customerExtras,
];

const listCustomerRules = [
  query('search').optional().isString().withMessage('Search must be text'),
  query('status')
    .optional({ values: 'falsy' })
    .isIn(['lead', 'active', 'inactive'])
    .withMessage('Status must be lead, active or inactive'),
  query('page').optional().isInt({ min: 1, max: 100000 }).withMessage('Page must be 1 or more'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('Limit must be 1 to 100'),
];

const interactionRules = [
  body('type')
    .isIn(['call', 'email', 'meeting', 'follow-up', 'purchase'])
    .withMessage('Type must be call, email, meeting, follow-up or purchase'),
  requiredText('description', 'Description'),
  body('amount')
    .optional({ values: 'null' })
    .isFloat({ min: 0 })
    .withMessage('Amount must be zero or more'),
  body('followUpDate')
    .optional({ values: 'null' })
    .isISO8601({ strict: true })
    .withMessage('Follow-up date must be a valid date'),
];

const roleRules = [
  body('role').isIn(['admin', 'staff']).withMessage('Role must be admin or staff'),
];

const statusRules = [
  body('isActive').isBoolean({ strict: true }).withMessage('isActive must be true or false'),
];

module.exports = {
  validate,
  idRule,
  registerRules,
  loginRules,
  createCustomerRules,
  updateCustomerRules,
  listCustomerRules,
  interactionRules,
  roleRules,
  statusRules,
};
