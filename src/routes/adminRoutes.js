const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
const adminMiddleware = require('../middleware/adminMiddleware');

// All routes here require being logged in AND being an admin
router.use(authMiddleware);
router.use(adminMiddleware);

router.get('/users', adminController.getUsers);
router.post('/approve-user', adminController.approveUser);
router.post('/reject-user', adminController.rejectUser);

module.exports = router;