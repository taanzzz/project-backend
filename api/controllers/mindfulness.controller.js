// 📁 File: api/controllers/mindfulness.controller.js
const { getCollections, getObjectId } = require('../../config/db');

// Mindfulness Zone-এর সকল কন্টেন্ট আনার ফাংশন
exports.getAllMindfulnessContent = async (req, res) => {
    try {
        const { mindfulnessCollection } = getCollections();
        const content = await mindfulnessCollection.find({}).toArray();
        res.send(content);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch mindfulness content." });
    }
};

// একটি নির্দিষ্ট কন্টেন্ট আনার ফাংশন (ভবিষ্যতে প্রয়োজন হতে পারে)
exports.getMindfulnessContentById = async (req, res) => {
    try {
        const { id } = req.params;
        const { mindfulnessCollection } = getCollections();
        const content = await mindfulnessCollection.findOne({ _id: getObjectId(id) });
        res.send(content);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch mindfulness content details." });
    }
};