// 📁 File: api/controllers/notification.controller.js
const { getCollections, getObjectId } = require('../../config/db');

exports.getNotifications = async (req, res) => {
    try {
        const { email } = req.decoded;
        const { usersCollection, notificationsCollection } = getCollections();
        const user = await usersCollection.findOne({ email });

        const notifications = await notificationsCollection.find({ recipientId: user._id })
            .sort({ createdAt: -1 })
            .limit(20) // সাম্প্রতিক ২০টি নোটিফিকেশন
            .toArray();
            
        res.send(notifications);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch notifications." });
    }
};

exports.markAsRead = async (req, res) => {
    try {
        const { email } = req.decoded;
        const { usersCollection, notificationsCollection } = getCollections();
        const user = await usersCollection.findOne({ email });

        await notificationsCollection.updateMany(
            { recipientId: user._id, read: false },
            { $set: { read: true } }
        );
        res.send({ message: "Notifications marked as read." });
    } catch (error) {
        res.status(500).send({ message: "Failed to mark notifications as read." });
    }
};