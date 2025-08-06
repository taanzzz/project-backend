// 📁 File: api/routes/review.route.js
const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller.js');
const { verifyToken } = require('../middlewares/auth.middleware.js');
const { verifyAdmin } = require('../middlewares/auth.middleware.js'); // ✅ verifyAdmin ইম্পোর্ট করুন
// একটি প্রোডাক্টের সকল রিভিউ আনার রুট
router.get('/:productId', reviewController.getReviewsForProduct);

// নতুন রিভিউ যোগ করার রুট (শুধুমাত্র লগইন করা ইউজারদের জন্য)
router.post('/', verifyToken, reviewController.addReview);
// ✅ রিভিউতে অ্যাডমিন রিপ্লাই দেওয়ার জন্য নতুন রুট
// POST /api/reviews/:id/reply
router.post('/:id/reply', verifyToken, verifyAdmin, reviewController.addAdminReplyToReview);

module.exports = router;