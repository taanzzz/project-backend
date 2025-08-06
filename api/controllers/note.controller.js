// 📁 File: api/controllers/note.controller.js
const { getCollections, getObjectId } = require('../../config/db');

// একটি নির্দিষ্ট বইয়ের জন্য সকল নোট/উক্তি আনার ফাংশন
exports.getNotesForBook = async (req, res) => {
    try {
        const { contentId } = req.params;
        const { email } = req.decoded;
        const { usersCollection, notesCollection } = getCollections();
        const user = await usersCollection.findOne({ email });

        const notes = await notesCollection.find({ 
            userId: user._id, 
            contentId: getObjectId(contentId) 
        }).sort({ createdAt: -1 }).toArray();
        
        res.send(notes);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch notes." });
    }
};

// নতুন নোট/উক্তি যোগ করার ফাংশন
exports.addNote = async (req, res) => {
    try {
        const { contentId, text, type } = req.body;
        const { email } = req.decoded;
        const { usersCollection, notesCollection } = getCollections();
        const user = await usersCollection.findOne({ email });

        if (!['note', 'quote'].includes(type)) {
            return res.status(400).send({ message: "Invalid type." });
        }

        const newNote = {
            userId: user._id,
            contentId: getObjectId(contentId),
            type,
            text,
            createdAt: new Date()
        };

        await notesCollection.insertOne(newNote);
        res.status(201).send({ message: "Note added successfully." });
    } catch (error) {
        res.status(500).send({ message: "Failed to add note." });
    }
};