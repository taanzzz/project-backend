// 📁 File: api/routes/user.route.js

const express = require('express');
const router = express.Router();
const userController = require('../controllers/user.controller');
const { verifyToken } = require('../middlewares/auth.middleware');

router.get('/profile/:email', verifyToken, userController.getUserProfile);

// ✅ ফলো/আনফলো করার জন্য নতুন রুট
// PATCH /api/users/:id/follow
router.patch('/:id/follow', verifyToken, userController.handleFollow);

// ✅ প্রোফাইল পেইজের জন্য নতুন রুট
// GET /api/users/profile-details/:id
router.get('/profile-details/:id', verifyToken, userController.getUserProfileDetails);

// ✅ ইউজার সাজেশনের জন্য নতুন রুট
// GET /api/users/suggestions
router.get('/suggestions', verifyToken, userController.getFollowSuggestions);

// ✅ পড়ার লক্ষ্য সেট করার জন্য নতুন রুট
// PATCH /api/users/reading-goal
router.patch('/reading-goal', verifyToken, userController.setReadingGoal);

// ✅ বই "পড়া হয়েছে" হিসেবে মার্ক করার জন্য নতুন রুট
// POST /api/users/mark-as-read
router.post('/mark-as-read', verifyToken, userController.markBookAsRead);

module.exports = router;