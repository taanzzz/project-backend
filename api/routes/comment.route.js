// 📁 File: api/routes/comment.route.js
const express = require('express');
const router = express.Router();
const commentController = require('../controllers/comment.controller.js');
const { verifyToken } = require('../middlewares/auth.middleware.js');

// কমেন্টে রিয়্যাকশন দেওয়ার রুট
// PATCH /api/comments/:id/react
router.patch('/:id/react', verifyToken, commentController.handleCommentReaction);

// GET /api/comments/:id/replies
router.get('/:id/replies', verifyToken, commentController.getRepliesForComment);

module.exports = router;