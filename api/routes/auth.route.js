// 📁 File: api/routes/auth.route.js

const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');

router.post('/jwt', authController.createTokenAndUser);

module.exports = router;