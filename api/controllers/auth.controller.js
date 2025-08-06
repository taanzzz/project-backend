// 📁 File: api/controllers/auth.controller.js

const jwt = require('jsonwebtoken');
const { getCollections } = require('../../config/db');

exports.createTokenAndUser = async (req, res) => {
    const userInfo = req.body;
    const { usersCollection } = getCollections();
    try {
        const user = await usersCollection.findOne({ email: userInfo.email });

        if (!user) {
            const newUser = {
                name: userInfo.name,
                email: userInfo.email,
                image: userInfo.photoURL,
                role: 'Member',
                createdAt: new Date(),
                followers: [], // ✅ নতুন ফিল্ড যোগ করা হয়েছে
                following: []  // ✅ নতুন ফিল্ড যোগ করা হয়েছে
            };
            await usersCollection.insertOne(newUser);
        }

        const dbUser = await usersCollection.findOne({ email: userInfo.email });
        
        const token = jwt.sign(
            { email: dbUser.email, role: dbUser.role },
            process.env.JWT_SECRET,
            { expiresIn: "24h" }
        );
        res.send({ token, role: dbUser.role });
    } catch (error) {
        res.status(500).send({ message: "Server error during authentication." });
    }
};