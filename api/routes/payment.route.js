// 📁 File: api/routes/payment.route.js

const express = require('express');
const router = express.Router();
const paymentController = require('../controllers/payment.controller.js');
const { verifyToken } = require('../middlewares/auth.middleware.js');

// পেমেন্ট সেশন তৈরির জন্য রুট
// POST /api/payment/initiate
router.post('/initiate', verifyToken, paymentController.initiatePayment);

// भविश्यতে পেমেন্ট সফল/ব্যর্থ হলে হ্যান্ডেল করার জন্য রুট
// router.post('/success/:tranId', paymentController.handleSuccess);
// router.post('/fail/:tranId', paymentController.handleFail);

module.exports = router;