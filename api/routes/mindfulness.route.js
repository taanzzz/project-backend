// 📁 File: api/routes/mindfulness.route.js
const express = require('express');
const router = express.Router();
const mindfulnessController = require('../controllers/mindfulness.controller.js');
const { verifyToken } = require('../middlewares/auth.middleware'); // ফিচারটি শুধু লগইন করা ইউজারদের জন্য

// সকল কন্টেন্ট আনার রুট
router.get('/', verifyToken, mindfulnessController.getAllMindfulnessContent);

// একটি নির্দিষ্ট কন্টেন্ট আনার রুট
router.get('/:id', verifyToken, mindfulnessController.getMindfulnessContentById);

module.exports = router;