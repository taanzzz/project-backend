// 📁 File: api/routes/game.route.js
const express = require('express');
const router = express.Router();
const gameController = require('../controllers/game.controller.js');

router.get('/', gameController.getAllGames);
router.get('/:id', gameController.getGameById);

module.exports = router;