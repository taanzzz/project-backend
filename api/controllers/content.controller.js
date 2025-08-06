// 📁 File: api/controllers/content.controller.js
const { getCollections, getObjectId } = require('../../config/db');


// --- লাইব্রেরির জন্য সকল অনুমোদিত কনটেন্ট আনার ফাংশন (আপডেটেড) ---
// --- লাইব্রেরি এবং স্টোরের জন্য সকল অনুমোদিত কনটেন্ট আনার ফাংশন (চূড়ান্ত) ---
exports.getApprovedContent = async (req, res) => {
    try {
        const { contentCollection } = getCollections();
        
        const content = await contentCollection.aggregate([
            // শুধুমাত্র অনুমোদিত (approved) কন্টেন্ট খোঁজা হচ্ছে
            { $match: { status: 'approved' } },
            {
                // feedbacks কালেকশন থেকে রিভিউ/ফিডব্যাক জয়েন করা হচ্ছে
                $lookup: {
                    from: 'feedbacks', // লাইব্রেরির ফিডব্যাক কালেকশনের নাম
                    localField: '_id',
                    foreignField: 'contentId',
                    as: 'feedbacks'
                }
            },
            {
                // reviews কালেকশন থেকে স্টোরের রিভিউ জয়েন করা হচ্ছে
                 $lookup: {
                    from: 'reviews', // স্টোরের রিভিউ কালেকশনের নাম
                    localField: '_id',
                    foreignField: 'productId',
                    as: 'reviews'
                }
            },
            {
                // গড় রেটিং এবং রিভিউ সংখ্যা গণনা করা
                $addFields: {
                    averageRating: { $avg: { $concatArrays: ["$feedbacks.rating", "$reviews.rating"] } },
                    reviewCount: { $size: { $concatArrays: ["$feedbacks", "$reviews"] } }
                }
            },
            // অপ্রয়োজনীয় ফিল্ডগুলো বাদ দেওয়া
            { $project: { feedbacks: 0, reviews: 0 } }
        ]).toArray();
        
        res.send(content);
    } catch (error) {
        console.error("Error fetching approved content:", error);
        res.status(500).send({ message: "Failed to fetch content." });
    }
};




// --- সমাধান: একটি নির্দিষ্ট বই/অডিওবুক আনার জন্য নতুন ফাংশন ---
exports.getContentById = async (req, res) => {
    const { id } = req.params;
    try {
        const { contentCollection } = getCollections();
        const content = await contentCollection.findOne({ _id: getObjectId(id) });
        if (!content) {
            return res.status(404).send({ message: "Content not found." });
        }
        res.send(content);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch content details." });
    }
};

// Add new content (Contributor only)
exports.addContent = async (req, res) => {
    const contentData = { ...req.body, status: 'pending', createdAt: new Date() };
    const { contentCollection } = getCollections();
    try {
        const result = await contentCollection.insertOne(contentData);
        res.status(201).send(result);
    } catch (error) {
        res.status(500).send({ message: "Failed to add content" });
    }
};

// Get content created by a specific contributor
exports.getMyContent = async (req, res) => {
    const { email } = req.params;
    if (req.decoded.email !== email) {
        return res.status(403).send({ message: "Forbidden access." });
    }
    const { contentCollection } = getCollections();
    try {
        const content = await contentCollection.find({ 'contributor.email': email }).toArray();
        res.send(content);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch your content" });
    }
};

// --- সমাধান: অ্যাডমিনের জন্য সকল কনটেন্ট আনার ফাংশন ---
exports.getAllContentForAdmin = async (req, res) => {
    try {
        const { contentCollection } = getCollections();
        const content = await contentCollection.find({}).sort({ createdAt: -1 }).toArray();
        res.send(content);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch content for admin." });
    }
};

// --- সমাধান: কনটেন্টের স্ট্যাটাস আপডেট করার ফাংশন ---
exports.handleContentStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
        return res.status(400).send({ message: 'Invalid status.' });
    }
    try {
        const { contentCollection } = getCollections();
        const result = await contentCollection.updateOne(
            { _id: getObjectId(id) },
            { $set: { status: status } }
        );
        res.send({ message: `Content has been ${status}.` });
    } catch (error) {
        res.status(500).send({ message: "Failed to update content status." });
    }
};


// 📁 File: api/controllers/content.controller.js

exports.getStoreBooks = async (req, res) => {
    try {
        const { sortBy, order = 'desc' } = req.query; // e.g., sortBy=reviewCount
        const { contentCollection } = getCollections();

        // সর্টিং অবজেক্ট তৈরি
        let sortQuery = { createdAt: -1 };
        if (sortBy) {
            sortQuery = { [sortBy]: order === 'asc' ? 1 : -1 };
        }

        const books = await contentCollection.aggregate([
            { $match: { isForSale: true } },
            {
                $lookup: {
                    from: 'reviews', // আপনার স্টোরের রিভিউ কালেকশনের নাম
                    localField: '_id',
                    foreignField: 'productId',
                    as: 'reviews'
                }
            },
            {
                $addFields: {
                    averageRating: { $avg: '$reviews.rating' },
                    reviewCount: { $size: '$reviews' }
                }
            },
            { $sort: sortQuery },
            { $project: { reviews: 0 } }
        ]).toArray();

        res.send(books);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch books for store." });
    }
};