// 📁 File: api/routes/bookmark.route.js
const express = require('express');
const router = express.Router();
const bookmarkController = require('../controllers/bookmark.controller.js');
const { verifyToken } = require('../middlewares/auth.middleware.js');

router.get('/', verifyToken, bookmarkController.getBookmarks);
router.post('/', verifyToken, bookmarkController.toggleBookmark);

module.exports = router;