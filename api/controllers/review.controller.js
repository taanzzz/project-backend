// 📁 File: api/controllers/review.controller.js
const { getCollections, getObjectId } = require('../../config/db');

exports.getReviewsForProduct = async (req, res) => {
    try {
        const { productId } = req.params;
        const { reviewsCollection } = getCollections();
        const reviews = await reviewsCollection.find({ productId: getObjectId(productId) }).sort({ createdAt: -1 }).toArray();
        res.send(reviews);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch reviews." });
    }
};

exports.addReview = async (req, res) => {
    try {
        const { productId, rating, comment } = req.body;
        const { email } = req.decoded; // verifyToken থেকে পাওয়া
        const { usersCollection, reviewsCollection } = getCollections();
        const user = await usersCollection.findOne({ email });

        if (!user) {
            return res.status(404).send({ message: "User not found." });
        }

        const newReview = {
            productId: getObjectId(productId),
            authorInfo: {
                _id: user._id,
                name: user.name,
                avatar: user.image
            },
            rating: Number(rating),
            comment,
            createdAt: new Date()
        };
        await reviewsCollection.insertOne(newReview);
        res.status(201).send({ message: "Review submitted successfully." });
    } catch (error) {
        console.error("Error submitting review:", error);
        res.status(500).send({ message: "Failed to submit review." });
    }
};

exports.addAdminReplyToReview = async (req, res) => {
    try {
        const { id: reviewId } = req.params;
        const { replyText } = req.body;
        const { email, role } = req.decoded; // অ্যাডমিনের তথ্য
        
        const { usersCollection, reviewsCollection } = getCollections();
        const adminUser = await usersCollection.findOne({ email });

        const adminReply = {
            authorInfo: {
                name: adminUser.name,
                avatar: adminUser.image,
                role: role
            },
            replyText,
            createdAt: new Date()
        };

        const result = await reviewsCollection.updateOne(
            { _id: getObjectId(reviewId) },
            { $set: { adminReply: adminReply } }
        );

        if (result.modifiedCount === 0) {
            return res.status(404).send({ message: "Review not found or couldn't be updated." });
        }
        res.status(200).send({ message: "Admin reply added successfully." });

    } catch (error) {
        res.status(500).send({ message: "Failed to add admin reply." });
    }
};