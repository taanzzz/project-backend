// 📁 File: api/controllers/game.controller.js
const { getCollections, getObjectId } = require('../../config/db');

exports.getAllGames = async (req, res) => {
    try {
        const { gamesCollection } = getCollections();
        const games = await gamesCollection.find({}).toArray();
        res.send(games);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch games." });
    }
};

exports.getGameById = async (req, res) => {
    try {
        const { id } = req.params;
        const { gamesCollection } = getCollections();
        const game = await gamesCollection.findOne({ _id: getObjectId(id) });
        res.send(game);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch game details." });
    }
};