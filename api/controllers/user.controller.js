// 📁 File: api/controllers/user.controller.js

const { getCollections, getObjectId } = require('../../config/db'); // getObjectId যোগ করতে হবে


exports.getUserProfile = async (req, res) => {
    const { email } = req.params;
    const { usersCollection } = getCollections();
    try {
        const user = await usersCollection.findOne({ email });
        res.send(user);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch user profile" });
    }
};

// ✅ অন্য ব্যবহারকারীকে ফলো/আনফলো করার ফাংশন
// 📁 File: api/controllers/user.controller.js

exports.handleFollow = async (req, res) => {
    const { id: followUserId } = req.params;
    const { email: currentUserEmail } = req.decoded;

    try {
        // ✅ notificationsCollection যোগ করা হয়েছে
        const { usersCollection, notificationsCollection } = getCollections();
        const currentUser = await usersCollection.findOne({ email: currentUserEmail });
        const userToFollow = await usersCollection.findOne({ _id: getObjectId(followUserId) });

        if (!userToFollow) return res.status(404).send({ message: "User to follow not found." });
        if (currentUser._id.equals(userToFollow._id)) return res.status(400).send({ message: "You cannot follow yourself." });

        const isFollowing = currentUser.following?.some(id => id.equals(userToFollow._id));
        const io = req.app.get('socketio');

        if (isFollowing) {
            // Unfollow Logic
            await usersCollection.updateOne({ _id: currentUser._id }, { $pull: { following: userToFollow._id } });
            await usersCollection.updateOne({ _id: userToFollow._id }, { $pull: { followers: currentUser._id } });
            res.send({ message: "User unfollowed." });
        } else {
            // Follow Logic
            await usersCollection.updateOne({ _id: currentUser._id }, { $push: { following: userToFollow._id } });
            await usersCollection.updateOne({ _id: userToFollow._id }, { $push: { followers: currentUser._id } });

            // ✅ নোটিফিকেশন তৈরি এবং পাঠানো
            const notification = {
                recipientId: userToFollow._id,
                senderInfo: { _id: currentUser._id, name: currentUser.name, avatar: currentUser.image },
                type: 'follow',
                message: `${currentUser.name} started following you.`,
                read: false,
                createdAt: new Date()
            };
            await notificationsCollection.insertOne(notification);
            io.emit('new_notification', notification); // ভবিষ্যতে নির্দিষ্ট ইউজারকে পাঠানো হবে

            res.send({ message: "User followed." });
        }
    } catch (error) {
        console.error("Error handling follow:", error);
        res.status(500).send({ message: "Failed to handle follow request." });
    }
};

// ✅ "Who to Follow" সেকশনের জন্য ইউজার সাজেশন দেওয়ার ফাংশন
exports.getFollowSuggestions = async (req, res) => {
    const { email: currentUserEmail } = req.decoded;
    try {
        const { usersCollection } = getCollections();
        const currentUser = await usersCollection.findOne({ email: currentUserEmail });
        
        const followingIds = currentUser.following || [];
        
        const suggestions = await usersCollection.aggregate([
            { 
                $match: { 
                    _id: { $ne: currentUser._id },
                    _id: { $nin: followingIds }
                } 
            },
            { $sample: { size: 5 } }
        ]).toArray();

        res.send(suggestions);
    } catch (error) {
        console.error("Error fetching follow suggestions:", error);
        res.status(500).send({ message: "Failed to fetch suggestions." });
    }
};

// 📁 File: api/controllers/user.controller.js

// ✅ একজন ব্যবহারকারীর প্রোফাইল এবং তার সকল পোস্ট আনার জন্য নতুন বা আপডেটেড ফাংশন
exports.getUserProfileDetails = async (req, res) => {
    try {
        const { id } = req.params;
        const { usersCollection, postsCollection } = getCollections();

        // ব্যবহারকারীর মূল তথ্য আনা হচ্ছে
        const user = await usersCollection.findOne(
            { _id: getObjectId(id) },
            // শুধুমাত্র প্রয়োজনীয় 필্ডগুলো আনা হচ্ছে
            { projection: { name: 1, email: 1, image: 1, followers: 1, following: 1 } }
        );

        if (!user) {
            return res.status(404).send({ message: "User not found." });
        }

        // ব্যবহারকারী যাদেরকে ফলো করছে (following), তাদের আইডিগুলো দিয়ে তাদের বিস্তারিত তথ্য আনা হচ্ছে
        const followingDetails = await usersCollection.find(
            // $in اپراتورটি অ্যারেতে থাকা সব আইডির সাথে মিলিয়ে ডেটা খোঁজে
            { _id: { $in: user.following || [] } },
            // শুধুমাত্র নাম এবং ছবি আনা হচ্ছে
            { projection: { name: 1, image: 1 } }
        ).toArray();
        
        // ব্যবহারকারীর করা সকল পোস্ট আনা হচ্ছে
        const posts = await postsCollection.find({ authorId: getObjectId(id) }).sort({ createdAt: -1 }).toArray();

        // সব ডেটা একসাথে ফ্রন্টএন্ডে পাঠানো হচ্ছে
        res.send({ user, posts, followingDetails });

    } catch (error) {
        console.error("Error fetching user profile details:", error);
        res.status(500).send({ message: "Failed to fetch profile details." });
    }
};


exports.setReadingGoal = async (req, res) => {
    try {
        const { target } = req.body;
        const { email } = req.decoded;
        const { usersCollection } = getCollections();

        const user = await usersCollection.findOne({ email });

        const result = await usersCollection.updateOne(
            { _id: user._id },
            { 
                $set: { 
                    "readingGoal.year": new Date().getFullYear(),
                    "readingGoal.target": Number(target),
                    // যদি completed সংখ্যা আগে থেকে না থাকে, তবে 0 সেট করা হবে
                    "readingGoal.completed": user.readingGoal?.completed || 0
                } 
            },
            { upsert: true } // যদি readingGoal অবজেক্ট না থাকে, তবে তৈরি করবে
        );
        res.send({ message: "Reading goal updated successfully." });
    } catch (error) {
        res.status(500).send({ message: "Failed to set reading goal." });
    }
};

// ✅ রিডিং স্ট্রিকের জন্য নতুন Helper ফাংশন
const isSameDay = (d1, d2) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
const isYesterday = (d1, d2) => {
    const yesterday = new Date(d2);
    yesterday.setDate(d2.getDate() - 1);
    return isSameDay(d1, yesterday);
};

// ... আপনার অন্যান্য কন্ট্রোলার ফাংশন (getUserProfile, handleFollow, ইত্যাদি) ...

// ✅ "Mark as Read" ফাংশনটি রিপ্লেস করুন
exports.markBookAsRead = async (req, res) => {
    try {
        const { contentId } = req.body;
        const { email } = req.decoded;
        const { usersCollection } = getCollections();
        const user = await usersCollection.findOne({ email });

        const isAlreadyRead = (user.readBooks || []).some(id => id.equals(getObjectId(contentId)));
        if (isAlreadyRead) {
            return res.status(400).send({ message: "Book already marked as read." });
        }

        const today = new Date();
        const streakData = user.readingStreak || { current: 0, lastUpdated: null };
        let newStreak = streakData.current;

        if (streakData.lastUpdated) {
            const lastUpdatedDate = new Date(streakData.lastUpdated);
            if (!isSameDay(lastUpdatedDate, today)) { // যদি আজকেই অন্য কোনো বই না পড়ে থাকে
                newStreak = isYesterday(lastUpdatedDate, today) ? streakData.current + 1 : 1;
            }
        } else {
            newStreak = 1; // প্রথমবার বই পড়া হচ্ছে
        }

        await usersCollection.updateOne(
            { _id: user._id },
            {
                $inc: { "readingGoal.completed": 1 },
                $addToSet: { readBooks: getObjectId(contentId) },
                $set: {
                    "readingStreak.current": newStreak,
                    "readingStreak.lastUpdated": today
                }
            }
        );
        res.send({ message: "Book marked as read and streak updated." });
    } catch (error) {
        res.status(500).send({ message: "Failed to mark book as read." });
    }
};