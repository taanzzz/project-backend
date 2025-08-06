// 📁 File: api/routes/content.route.js
const express = require('express');
const router = express.Router();
const contentController = require('../controllers/content.controller');
const { verifyToken, verifyAdmin, verifyContributor } = require('../middlewares/auth.middleware');

// --- নতুন GET রুট ---
router.get('/', contentController.getApprovedContent);

router.get('/:id', verifyToken, contentController.getContentById);

// --- Contributor Routes ---
router.post('/', verifyToken, verifyContributor, contentController.addContent);
router.get('/my-content/:email', verifyToken, verifyContributor, contentController.getMyContent);
router.get('/admin/all', verifyToken, verifyAdmin, contentController.getAllContentForAdmin);
router.patch('/admin/status/:id', verifyToken, verifyAdmin, contentController.handleContentStatus);
// GET /api/content/store-books
router.get('/store-books', contentController.getStoreBooks);

module.exports = router;