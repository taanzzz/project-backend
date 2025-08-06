// 📁 File: api/routes/message.route.js

const express = require('express');
const router = express.Router();
const messageController = require('../controllers/message.controller.js');
const { verifyToken } = require('../middlewares/auth.middleware.js');

// সকল কথোপকথনের তালিকা আনার রুট
router.get('/conversations', verifyToken, messageController.getConversations);

// কথোপকথন খোঁজা বা তৈরির জন্য রুট
router.post('/conversations/find-or-create', verifyToken, messageController.findOrCreateConversation);

// নতুন মেসেজ পাঠানোর রুট
router.post('/', verifyToken, messageController.sendMessage);

// একটি নির্দিষ্ট কথোপকথনের সকল মেসেজ আনার রুট
router.get('/:conversationId', verifyToken, messageController.getMessages);

// GET /api/messages/conversations/:conversationId (একটি কথোপকথনের বিস্তারিত)
router.get('/conversations/:conversationId', verifyToken, messageController.getConversationDetails);

module.exports = router;