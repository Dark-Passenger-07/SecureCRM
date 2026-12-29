// Module 4: Customer Management
const express = require('express');
const {
  getCustomers,
  createCustomer,
  getCustomer,
  updateCustomer,
  deleteCustomer,
} = require('../controllers/customerController');
const { exportCustomers } = require('../controllers/exportController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const {
  validate,
  idRule,
  createCustomerRules,
  updateCustomerRules,
  listCustomerRules,
} = require('../middleware/validate');

const router = express.Router();

// Every customer route needs a logged-in user.
router.use(protect);

router.get('/', listCustomerRules, validate, getCustomers);
router.post('/', createCustomerRules, validate, createCustomer);
// Must come before '/:id', otherwise Express would read "export" as an id.
router.get('/export', authorize('admin'), exportCustomers);

router.get('/:id', idRule, validate, getCustomer);
router.put('/:id', idRule, updateCustomerRules, validate, updateCustomer);

// Only an admin may delete.
router.delete('/:id', authorize('admin'), idRule, validate, deleteCustomer);

module.exports = router;
