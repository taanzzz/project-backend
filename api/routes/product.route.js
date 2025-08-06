// 📁 File: api/routes/product.route.js

const express = require('express');
const router = express.Router();
const productController = require('../controllers/product.controller.js');

// সকল প্রোডাক্ট আনার রুট
router.get('/', productController.getAllProducts);

// একটি নির্দিষ্ট প্রোডাক্ট আনার রুট
router.get('/:id', productController.getProductById);
router.get('/tags/:tag', productController.getProductsByTag);
router.get('/category/:categoryName', productController.getProductsByCategory);

module.exports = router;