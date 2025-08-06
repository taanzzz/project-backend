// 📁 File: api/controllers/feedback.controller.js

const { getCollections, getObjectId } = require('../../config/db');
const { ObjectId } = require('mongodb');

// একটি নির্দিষ্ট বইয়ের সকল ফিডব্যাক আনার ফাংশন
// ✅ একটি নির্দিষ্ট বইয়ের সকল ফিডব্যাক আনার ফাংশন
exports.getFeedbacks = async (req, res) => {
    try {
        const { contentId } = req.params;
        const { feedbacksCollection } = getCollections();
        
        // ✅ অ্যাগ্রিগেশন ব্যবহার করে লেখকের ইমেইল যোগ করা হচ্ছে
        const feedbacks = await feedbacksCollection.aggregate([
            { $match: { contentId: getObjectId(contentId) } },
            { $sort: { createdAt: -1 } },
            {
                // users কালেকশন থেকে লেখকের ইমেইল আনা হচ্ছে
                $lookup: {
                    from: 'users',
                    localField: 'authorInfo._id',
                    foreignField: '_id',
                    as: 'authorDetails'
                }
            },
            {
                $unwind: '$authorDetails' // অ্যারে থেকে অবজেক্টে পরিণত করা
            },
            {
                // authorInfo-এর সাথে ইমেইল যুক্ত করা
                $addFields: {
                    'authorInfo.email': '$authorDetails.email'
                }
            },
            {
                // অপ্রয়োজনীয় authorDetails 필드টি বাদ দেওয়া
                $project: {
                    authorDetails: 0
                }
            }
        ]).toArray();
        
        res.send(feedbacks);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch feedbacks." });
    }
};
// নতুন ফিডব্যাক যোগ করার ফাংশন
exports.addFeedback = async (req, res) => {
    try {
        const { contentId, rating, comment } = req.body;
        const { email } = req.decoded;
        const { usersCollection, feedbacksCollection } = getCollections();
        const user = await usersCollection.findOne({ email });

        if (!user) {
            return res.status(404).send({ message: "User not found." });
        }

        const newFeedback = {
            contentId: getObjectId(contentId),
            authorInfo: {
                _id: user._id,
                name: user.name,
                avatar: user.image,
                email: user.email // ✅ ইমেইল এখানে যোগ করা হয়েছে
            },
            rating: Number(rating),
            comment,
            createdAt: new Date(),
            replies: []
        };

        await feedbacksCollection.insertOne(newFeedback);
        res.status(201).send({ message: "Feedback submitted successfully." });
    } catch (error) {
        console.error("Error submitting feedback:", error);
        res.status(500).send({ message: "Failed to submit feedback." });
    }
};

// ✅ ফিডব্যাকে রিপ্লাই যোগ করার ফাংশন
exports.addReplyToFeedback = async (req, res) => {
    try {
        const { id: feedbackId } = req.params;
        const { replyText } = req.body;
        const { email, role } = req.decoded;
        const { usersCollection, feedbacksCollection } = getCollections();
        
        const user = await usersCollection.findOne({ email });

        const newReply = {
            replyId: new ObjectId(), // প্রতিটি রিপ্লাইয়ের জন্য একটি ইউনিক আইডি
            authorInfo: {
                name: user.name,
                avatar: user.image,
                role: role
            },
            replyText,
            createdAt: new Date()
        };

        const result = await feedbacksCollection.updateOne(
            { _id: getObjectId(feedbackId) },
            { $push: { replies: newReply } }
        );

        if (result.modifiedCount === 0) {
            return res.status(404).send({ message: "Feedback not found or couldn't be updated." });
        }

        res.status(201).send({ message: "Reply added successfully." });

    } catch (error) {
        res.status(500).send({ message: "Failed to add reply." });
    }
};