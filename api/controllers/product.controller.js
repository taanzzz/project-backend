// 📁 File: api/controllers/product.controller.js

const { getCollections, getObjectId } = require('../../config/db');

// সকল প্রোডাক্ট আনার ফাংশন
exports.getAllProducts = async (req, res) => {
    try {
        const { productsCollection } = getCollections();
        const products = await productsCollection.find({}).toArray();
        res.send(products);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch products." });
    }
};

// একটি নির্দিষ্ট প্রোডাক্ট আনার ফাংশন (ভবিষ্যতের জন্য)
exports.getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        const { productsCollection } = getCollections();
        const product = await productsCollection.findOne({ _id: getObjectId(id) });
        res.send(product);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch product details." });
    }
};

// ✅ ট্যাগ অনুযায়ী প্রোডাক্ট খোঁজার নতুন ফাংশন
exports.getProductsByTag = async (req, res) => {
    try {
        const { tag } = req.params; // যেমন: 'bestseller', 'new-arrival'
        const { productsCollection } = getCollections();
        const products = await productsCollection.find({ tags: tag }).toArray();
        res.send(products);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch products by tag." });
    }
};

// ✅ ক্যাটাগরি অনুযায়ী প্রোডাক্ট খোঁজার ফাংশন
exports.getProductsByCategory = async (req, res) => {
    try {
        const { categoryName } = req.params;
        const { productsCollection } = getCollections();
        const products = await productsCollection.find({ 
            // ক্যাটাগরি নামের প্রথম অক্ষর বড় হাতের ধরে নেওয়া হচ্ছে
            category: { $regex: `^${categoryName}$`, $options: 'i' } 
        }).toArray();
        res.send(products);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch products by category." });
    }
};