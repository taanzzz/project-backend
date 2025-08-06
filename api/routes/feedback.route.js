// 📁 File: api/routes/feedback.route.js
const express = require('express');
const router = express.Router();
const feedbackController = require('../controllers/feedback.controller.js');
const { verifyToken } = require('../middlewares/auth.middleware.js');
const verifyAdminOrContributor = require('../middlewares/verifyAdminOrContributor.js');

router.get('/:contentId', feedbackController.getFeedbacks);
router.post('/', verifyToken, feedbackController.addFeedback);

// POST /api/feedbacks/:id/reply
router.post('/:id/reply', verifyToken, verifyAdminOrContributor, feedbackController.addReplyToFeedback);

module.exports = router;