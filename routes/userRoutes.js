// Module 5: Interactions & Admin
const express = require('express');
const {
  getUsers,
  changeRole,
  changeStatus,
  deleteUser,
} = require('../controllers/userController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { validate, idRule, roleRules, statusRules } = require('../middleware/validate');

const router = express.Router();

// Every route in this file: logged in first, then admin only.
router.use(protect, authorize('admin'));

router.get('/', getUsers);
router.patch('/:id/role', idRule, roleRules, validate, changeRole);
router.patch('/:id/status', idRule, statusRules, validate, changeStatus);
router.delete('/:id', idRule, validate, deleteUser);

module.exports = router;
