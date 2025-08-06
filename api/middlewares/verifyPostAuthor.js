// 📁 File: api/middlewares/verifyPostAuthor.js
const { getCollections, getObjectId } = require('../../config/db');

const verifyPostAuthor = async (req, res, next) => {
    const { id: postId } = req.params;
    const { email: userEmail } = req.decoded;

    try {
        const { postsCollection } = getCollections();
        const post = await postsCollection.findOne({ _id: getObjectId(postId) });

        if (!post) {
            return res.status(404).send({ message: "Post not found." });
        }

        if (post.authorInfo.email !== userEmail) {
            return res.status(403).send({ message: "Forbidden access. You are not the author of this post." });
        }

        next(); // যদি লেখক হয়, তবে পরবর্তী ধাপে যাবে

    } catch (error) {
        res.status(500).send({ message: "Middleware error." });
    }
};

module.exports = verifyPostAuthor;