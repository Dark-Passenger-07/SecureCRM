// Module 5: Interactions & Admin
const Customer = require('../models/Customer');
const Interaction = require('../models/Interaction');

// GET /api/customers/:id/interactions
async function getInteractions(req, res) {
  if (!(await Customer.exists({ _id: req.params.id }))) {
    return res.status(404).json({ message: 'Customer not found' });
  }

  const interactions = await Interaction.find({ customer: req.params.id })
    .sort({ createdAt: -1, _id: -1 }) // newest first
    .populate('createdBy', 'name');
  res.json({ interactions });
}

// POST /api/customers/:id/interactions
async function addInteraction(req, res) {
  if (!(await Customer.exists({ _id: req.params.id }))) {
    return res.status(404).json({ message: 'Customer not found' });
  }

  const { type, description, amount, followUpDate } = req.body;
  const interaction = await Interaction.create({
    customer: req.params.id, // from the URL
    type,
    description,
    amount,
    followUpDate,
    createdBy: req.user._id, // from the token
  });
  res.status(201).json({ interaction });
}

// DELETE /api/interactions/:id (admin only)
async function deleteInteraction(req, res) {
  const interaction = await Interaction.findByIdAndDelete(req.params.id);
  if (!interaction) return res.status(404).json({ message: 'Interaction not found' });
  res.json({ message: 'Interaction deleted' });
}

module.exports = { getInteractions, addInteraction, deleteInteraction };
