// Module 5: Interactions & Admin
const express = require('express');
const {
  getInteractions,
  addInteraction,
  deleteInteraction,
} = require('../controllers/interactionController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { validate, idRule, interactionRules } = require('../middleware/validate');

// Nested under a customer: /api/customers/:id/interactions
// mergeParams lets this router read the :id that belongs to the parent path.
const customerInteractionRouter = express.Router({ mergeParams: true });
customerInteractionRouter.use(protect);
customerInteractionRouter.get('/', idRule, validate, getInteractions);
customerInteractionRouter.post('/', idRule, interactionRules, validate, addInteraction);

// A single interaction: /api/interactions/:id
const interactionRouter = express.Router();
interactionRouter.delete('/:id', protect, authorize('admin'), idRule, validate, deleteInteraction);

module.exports = { customerInteractionRouter, interactionRouter };
