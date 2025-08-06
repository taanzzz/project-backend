// 📁 File: api/routes/note.route.js
const express = require('express');
const router = express.Router();
const noteController = require('../controllers/note.controller.js');
const { verifyToken } = require('../middlewares/auth.middleware.js');

// একটি বইয়ের জন্য সকল নোট/উক্তি আনা
router.get('/:contentId', verifyToken, noteController.getNotesForBook);

// নতুন নোট/উক্তি যোগ করা
router.post('/', verifyToken, noteController.addNote);

module.exports = router;