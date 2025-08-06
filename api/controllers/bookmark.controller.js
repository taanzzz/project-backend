// 📁 File: api/controllers/bookmark.controller.js

const { getCollections, getObjectId } = require('../../config/db');

// ব্যবহারকারীর সকল বুকমার্ক আনার ফাংশন
exports.getBookmarks = async (req, res) => {
    try {
        const { email } = req.decoded;
        const { usersCollection, bookmarksCollection } = getCollections();
        const user = await usersCollection.findOne({ email });

        // ✅ অ্যাগ্রিগেশন ব্যবহার করে বুকমার্ক করা বইয়ের বিস্তারিত তথ্য আনা হচ্ছে
        const bookmarks = await bookmarksCollection.aggregate([
            { $match: { userId: user._id } },
            { $sort: { createdAt: -1 } },
            {
                $lookup: {
                    from: 'content', // 'content' কালেকশন থেকে তথ্য নেওয়া হচ্ছে
                    localField: 'contentId',
                    foreignField: '_id',
                    as: 'bookDetails'
                }
            },
            { $unwind: '$bookDetails' },
            { $replaceRoot: { newRoot: '$bookDetails' } } // শুধুমাত্র বইয়ের তথ্য পাঠানো হচ্ছে
        ]).toArray();

        res.send(bookmarks);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch bookmarks." });
    }
};
// একটি নতুন বুকমার্ক যোগ বা মুছে ফেলার ফাংশন
exports.toggleBookmark = async (req, res) => {
    try {
        const { contentId } = req.body;
        const { email } = req.decoded;
        const { usersCollection, bookmarksCollection } = getCollections();
        const user = await usersCollection.findOne({ email });

        const existingBookmark = await bookmarksCollection.findOne({
            userId: user._id,
            contentId: getObjectId(contentId)
        });

        if (existingBookmark) {
            // যদি বুকমার্ক আগে থেকেই থাকে, তবে মুছে ফেলা হবে
            await bookmarksCollection.deleteOne({ _id: existingBookmark._id });
            res.send({ message: "Bookmark removed." });
        } else {
            // যদি না থাকে, তবে নতুন বুকমার্ক যোগ করা হবে
            const newBookmark = {
                userId: user._id,
                contentId: getObjectId(contentId),
                createdAt: new Date()
            };
            await bookmarksCollection.insertOne(newBookmark);
            res.status(201).send({ message: "Bookmarked successfully." });
        }
    } catch (error) {
        res.status(500).send({ message: "Failed to toggle bookmark." });
    }
};