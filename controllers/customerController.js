// Module 4: Customer Management
const Customer = require('../models/Customer');
const Interaction = require('../models/Interaction');

// Copies only the fields a user may set. Anything else in the body, such as
// createdBy, is ignored.
const ALLOWED_FIELDS = ['name', 'phone', 'email', 'address', 'company', 'notes', 'status'];

function pickAllowed(body) {
  const data = {};
  for (const field of ALLOWED_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }
  return data;
}

// Puts a \ before characters that have a special meaning in a regular
// expression, so the search text is matched exactly as typed.
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// GET /api/customers?search=&status=&page=&limit=
async function getCustomers(req, res) {
  const { search, status } = req.query;
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;

  // Build the filter from whatever was sent.
  const filter = {};
  if (status) filter.status = status;
  if (search && search.trim()) {
    // Option "i" ignores upper and lower case. $or: any one of the fields may match.
    const match = { $regex: escapeRegex(search.trim()), $options: 'i' };
    filter.$or = [{ name: match }, { email: match }, { company: match }];
  }

  // Fetch one page and count all matches at the same time.
  const [customers, total] = await Promise.all([
    Customer.find(filter)
      .sort({ createdAt: -1, _id: -1 }) // newest first; _id settles ties
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('createdBy', 'name'),
    Customer.countDocuments(filter),
  ]);

  res.json({ customers, total, page, pages: Math.ceil(total / limit) });
}

// POST /api/customers
async function createCustomer(req, res) {
  const customer = await Customer.create({
    ...pickAllowed(req.body),
    createdBy: req.user._id, // from the token, never from the body
  });
  res.status(201).json({ customer });
}

// GET /api/customers/:id
async function getCustomer(req, res) {
  const customer = await Customer.findById(req.params.id).populate('createdBy', 'name');
  if (!customer) return res.status(404).json({ message: 'Customer not found' });
  res.json({ customer });
}

// PUT /api/customers/:id
async function updateCustomer(req, res) {
  const customer = await Customer.findByIdAndUpdate(
    req.params.id,
    { $set: pickAllowed(req.body) },
    {
      returnDocument: 'after', // return the updated version
      runValidators: true, // schema rules do not run on updates by default
    }
  ).populate('createdBy', 'name');
  if (!customer) return res.status(404).json({ message: 'Customer not found' });
  res.json({ customer });
}

// DELETE /api/customers/:id (admin only)
async function deleteCustomer(req, res) {
  const customer = await Customer.findById(req.params.id);
  if (!customer) return res.status(404).json({ message: 'Customer not found' });

  // Cascade delete: remove the interactions first, so that a failure halfway
  // never leaves interactions pointing at a customer that no longer exists.
  await Interaction.deleteMany({ customer: customer._id });
  await customer.deleteOne();

  res.json({ message: 'Customer and related interactions deleted' });
}

module.exports = { getCustomers, createCustomer, getCustomer, updateCustomer, deleteCustomer };
