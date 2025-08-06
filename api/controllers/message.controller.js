// 📁 File: api/controllers/message.controller.js

const { getCollections, getObjectId } = require('../../config/db');

// একটি কথোপকথনের সকল মেসেজ আনার ফাংশন
exports.getMessages = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { messagesCollection } = getCollections();

        const messages = await messagesCollection.find({
            conversationId: getObjectId(conversationId)
        }).sort({ createdAt: 1 }).toArray();

        res.send(messages);
    } catch (error) {
        res.status(500).send({ message: 'Failed to fetch messages.' });
    }
};

// মেসেজ পাঠানোর ফাংশন
exports.sendMessage = async (req, res) => {
    try {
        const { recipientId, content } = req.body;
        const { email: senderEmail } = req.decoded;
        const { usersCollection, conversationsCollection, messagesCollection } = getCollections();

        const sender = await usersCollection.findOne({ email: senderEmail });
        const recipient = await usersCollection.findOne({ _id: getObjectId(recipientId) });

        if (!recipient) return res.status(404).send({ message: 'Recipient not found.' });

        let conversation = await conversationsCollection.findOne({
            participants: { $all: [sender._id, recipient._id] }
        });

        if (!conversation) {
            const result = await conversationsCollection.insertOne({
                participants: [sender._id, recipient._id],
                updatedAt: new Date()
            });
            conversation = { _id: result.insertedId };
        }
        
        const newMessage = {
            conversationId: conversation._id,
            senderId: sender._id,
            recipientId: recipient._id,
            content,
            status: 'sent',
            createdAt: new Date()
        };
        const result = await messagesCollection.insertOne(newMessage);
        const savedMessage = await messagesCollection.findOne({_id: result.insertedId});
        
        await conversationsCollection.updateOne(
            { _id: conversation._id },
            { $set: { lastMessage: content, lastMessageSenderId: sender._id, updatedAt: new Date() } }
        );

        const io = req.app.get('socketio');
        io.emit('new_message', savedMessage);

        res.status(201).send(savedMessage);

    } catch (error) {
        res.status(500).send({ message: 'Failed to send message.' });
    }
};

// ব্যবহারকারীর সকল কথোপকথনের তালিকা আনার ফাংশন
exports.getConversations = async (req, res) => {
    try {
        const { email: currentUserEmail } = req.decoded;
        const { usersCollection, conversationsCollection } = getCollections();
        const currentUser = await usersCollection.findOne({ email: currentUserEmail });

        const conversations = await conversationsCollection.aggregate([
            { $match: { participants: currentUser._id } },
            { $sort: { updatedAt: -1 } },
            { $lookup: { from: 'users', localField: 'participants', foreignField: '_id', as: 'participantDetails'}},
            { $project: {
                _id: 1, lastMessage: 1, updatedAt: 1,
                otherParticipant: {
                    $arrayElemAt: [
                        { $filter: { input: "$participantDetails", as: "participant", cond: { $ne: [ "$$participant._id", currentUser._id ] }}},
                        0
                    ]
                }
            }}
        ]).toArray();
        res.send(conversations);
    } catch (error) {
        res.status(500).send({ message: 'Failed to fetch conversations.' });
    }
};

// কথোপকথন খোঁজা বা তৈরি করার ফাংশন
exports.findOrCreateConversation = async (req, res) => {
    try {
        const { recipientId } = req.body;
        const { email: senderEmail } = req.decoded;
        const { usersCollection, conversationsCollection } = getCollections();
        const sender = await usersCollection.findOne({ email: senderEmail });
        const recipient = await usersCollection.findOne({ _id: getObjectId(recipientId) });

        if (!recipient) return res.status(404).send({ message: 'Recipient not found.' });

        let conversation = await conversationsCollection.findOne({
            participants: { $all: [sender._id, recipient._id] }
        });

        if (!conversation) {
            const result = await conversationsCollection.insertOne({
                participants: [sender._id, recipient._id],
                lastMessage: "",
                updatedAt: new Date()
            });
            conversation = { _id: result.insertedId };
        }
        res.status(200).send({ conversationId: conversation._id });
    } catch (error) {
        res.status(500).send({ message: 'Failed to find or create conversation.' });
    }
};

// একটি নির্দিষ্ট কথোপকথনের বিস্তারিত তথ্য আনার ফাংশন
exports.getConversationDetails = async (req, res) => {
    try {
        const { conversationId } = req.params;
        const { usersCollection, conversationsCollection } = getCollections();
        const currentUser = await usersCollection.findOne({ email: req.decoded.email });

        const conversation = await conversationsCollection.aggregate([
            { $match: { _id: getObjectId(conversationId) } },
            { $lookup: { from: 'users', localField: 'participants', foreignField: '_id', as: 'participantDetails'}},
            { $project: {
                _id: 1, lastMessage: 1, updatedAt: 1,
                participantDetails: {
                    $map: {
                        input: "$participantDetails",
                        as: "participant",
                        in: { _id: "$$participant._id", name: "$$participant.name", email: "$$participant.email", image: "$$participant.image" }
                    }
                }
            }}
        ]).toArray();

        if (!conversation.length) {
            return res.status(404).send({ message: "Conversation not found." });
        }
        res.send(conversation[0]);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch conversation details." });
    }
};