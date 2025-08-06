// File: api/controllers/post.controller.js
const { getCollections, getObjectId } = require('../../config/db'); // getObjectId যোগ করা হয়েছে
const { GoogleGenerativeAI } = require('@google/generative-ai');

// Gemini API ইনিশিয়ালাইজ করা হচ্ছে
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ✅ নিশ্চিত করুন ফাংশনের আগে 'async' শব্দটি আছে
exports.createPost = async (req, res) => { 
    try {
        const { content } = req.body;
        const { email } = req.decoded; // verifyToken middleware থেকে পাওয়া

        // --- ধাপ ক: পোস্টের কনটেন্ট ভ্যালিডেশন (Gemini API) ---
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

        const prompt = `
            You are a content moderator for a community platform called "Mind Over Myth".
            Your task is to analyze the following post content and classify it as either 'approved' or 'rejected'.
            Your response must be only one word: either "approved" or "rejected".

            Rules for approval:
            1. The content must be educational, insightful, or promote positive discussion.
            2. The content must not contain hate speech, negativity, profanity, advertisements, or personal attacks.
            3. The content must be relevant to topics like philosophy, personal growth, science,education or learning.

            Analyze this content: "${content}"
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const validation = response.text().trim().toLowerCase();

        if (validation !== 'approved') {
            return res.status(403).send({ message: "Your post does not meet the community guidelines. Please ensure it is positive and educational." });
        }

        // --- ধাপ খ: পোস্ট ডেটাবেসে সেভ করা ---
        const { usersCollection, postsCollection } = getCollections();
        
        const user = await usersCollection.findOne({ email });
        if (!user) {
            return res.status(404).send({ message: "User not found." });
        }

        const newPost = {
            authorId: user._id,
            authorInfo: { name: user.name, email: user.email, avatar: user.image },
            content,
            reactions: { like: 0, love: 0, care: 0, wow: 0, dislike: 0 },
            totalReactions: 0,
            whoReacted: [],
            comments: [],
            privacy: 'public', // ✅ নতুন প্রাইভেসি ফিল্ড
            createdAt: new Date()
        };

        const postResult = await postsCollection.insertOne(newPost);

        // ✅ নতুন পোস্ট সম্পর্কে সব ক্লায়েন্টকে জানানো
        if (postResult.insertedId) {
            const createdPost = await postsCollection.findOne({ _id: postResult.insertedId });
            const io = req.app.get('socketio');
            io.emit('new_post', createdPost);
        }

        res.status(201).send(postResult);

    } catch (error) {
        console.error("Error creating post:", error);
        res.status(500).send({ message: "Failed to create post." });
    }
};

// ✅ সকল পোস্ট নিয়ে আসার জন্য নতুন ফাংশন
exports.getAllPosts = async (req, res) => {
    try {
        const { postsCollection } = getCollections();
        const posts = await postsCollection.find({}).sort({ createdAt: -1 }).toArray();
        console.log("Fetched posts:", posts); // Debug log
        res.setHeader('Content-Type', 'application/json; charset=utf-8'); // Ensure UTF-8 encoding
        res.status(200).send(posts);
    } catch (error) {
        console.error("Error fetching posts:", error);
        res.status(500).send({ message: "Failed to fetch posts." });
    }
};
// 📁 File: api/controllers/post.controller.js
// 📁 File: api/controllers/post.controller.js

// 📁 File: api/controllers/post.controller.js

exports.handleReaction = async (req, res) => {
    const { id: postId } = req.params;
    const { reactionType } = req.body;
    const { email } = req.decoded;

    const allowedReactions = ['like', 'love', 'care', 'wow', 'dislike'];
    if (!allowedReactions.includes(reactionType)) {
        return res.status(400).send({ message: 'Invalid reaction type.' });
    }

    try {
        // ✅ notificationsCollection যোগ করা হয়েছে
        const { usersCollection, postsCollection, notificationsCollection } = getCollections();
        const currentUser = await usersCollection.findOne({ email });
        const post = await postsCollection.findOne({ _id: getObjectId(postId) });
        if (!post) return res.status(404).send({ message: 'Post not found.' });

        const userReactionIndex = post.whoReacted.findIndex(r => r.userEmail === email);
        
        if (userReactionIndex > -1) { // ব্যবহারকারী আগে থেকেই রিয়্যাক্ট করেছে
            const existingReaction = post.whoReacted[userReactionIndex];
            
            if (existingReaction.reactionType === reactionType) {
                // একই রিয়্যাকশন আবার ক্লিক করেছে (Undo Reaction)
                await postsCollection.updateOne(
                    { _id: getObjectId(postId) },
                    { 
                        $inc: { [`reactions.${reactionType}`]: -1, totalReactions: -1 },
                        $pull: { whoReacted: { userEmail: email } }
                    }
                );
            } else {
                // রিয়্যাকশন পরিবর্তন করেছে (Change Reaction)
                await postsCollection.updateOne(
                    { _id: getObjectId(postId), "whoReacted.userEmail": email },
                    { 
                        $inc: { 
                            [`reactions.${existingReaction.reactionType}`]: -1,
                            [`reactions.${reactionType}`]: 1 
                        },
                        $set: { "whoReacted.$.reactionType": reactionType }
                    }
                );
            }
        } else { // ব্যবহারকারী প্রথমবার রিয়্যাক্ট করছে
            await postsCollection.updateOne(
                { _id: getObjectId(postId) },
                {
                    $inc: { [`reactions.${reactionType}`]: 1, totalReactions: 1 },
                    $push: { whoReacted: { userEmail: email, reactionType } }
                }
            );
        }
        
        const updatedPost = await postsCollection.findOne({ _id: getObjectId(postId) });
        const io = req.app.get('socketio');
        io.emit('update_reaction', { 
            postId, 
            reactions: updatedPost.reactions,
            totalReactions: updatedPost.totalReactions,
            whoReacted: updatedPost.whoReacted
        });

        // --- ✅ নতুন নোটিফিকেশন তৈরির লজিক ---
        // নিজের পোস্টে নিজে রিয়্যাক্ট করলে নোটিফিকেশন যাবে না
        if (!post.authorId.equals(currentUser._id)) {
            const notification = {
                recipientId: post.authorId,
                senderInfo: { _id: currentUser._id, name: currentUser.name, avatar: currentUser.image },
                type: 'reaction',
                message: `${currentUser.name} reacted to your post.`,
                entityId: post._id,
                read: false,
                createdAt: new Date()
            };
            await notificationsCollection.insertOne(notification);
            io.emit('new_notification', notification);
        }
        // --- নোটিফিকেশন লজিক শেষ ---

        res.status(200).send({ message: 'Reaction updated successfully.' });

    } catch (error) {
        console.error("Error handling reaction:", error);
        res.status(500).send({ message: 'Failed to update reaction.' });
    }
};
// ✅ পোস্ট ডিলিট করার ফাংশন
exports.deletePost = async (req, res) => {
    try {
        const { id } = req.params;
        const { postsCollection } = getCollections();

        const result = await postsCollection.deleteOne({ _id: getObjectId(id) });

        if (result.deletedCount === 0) {
            return res.status(404).send({ message: "Post not found." });
        }

        res.status(200).send({ message: "Post deleted successfully." });

    } catch (error) {
        console.error("Error deleting post:", error);
        res.status(500).send({ message: "Failed to delete post." });
    }
};

// ✅ পোস্ট এডিট করার ফাংশন
exports.updatePost = async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;
        
        // Gemini API দিয়ে নতুন কনটেন্ট ভ্যালিডেট করা (ঐচ্ছিক কিন্তু কার্যকরী)
        const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });
        const prompt = `Analyze this content for approval (must be positive, educational): "${content}"`;
        const result = await model.generateContent(prompt);
        const validation = (await result.response).text().trim().toLowerCase();

        if (validation !== 'approved') {
            return res.status(403).send({ message: "Your edited post does not meet the community guidelines." });
        }
        
        const { postsCollection } = getCollections();
        await postsCollection.updateOne(
            { _id: getObjectId(id) },
            { $set: { content: content, lastModified: new Date() } }
        );
        res.status(200).send({ message: "Post updated successfully." });
    } catch (error) {
        res.status(500).send({ message: "Failed to update post." });
    }
};

// ✅ পোস্টের প্রাইভেসি পরিবর্তন করার ফাংশন
exports.updatePostPrivacy = async (req, res) => {
    try {
        const { id } = req.params;
        const { privacy } = req.body; // 'public' or 'only_me'

        if (!['public', 'only_me'].includes(privacy)) {
            return res.status(400).send({ message: "Invalid privacy setting." });
        }

        const { postsCollection } = getCollections();
        await postsCollection.updateOne(
            { _id: getObjectId(id) },
            { $set: { privacy: privacy } }
        );
        res.status(200).send({ message: `Post is now ${privacy}.` });
    } catch (error) {
        res.status(500).send({ message: "Failed to update privacy." });
    }
};

// ✅ একটি পোস্টে নতুন কমেন্ট করার ফাংশন
// 📁 File: api/controllers/post.controller.js

// 📁 File: api/controllers/post.controller.js

exports.createComment = async (req, res) => {
    const { id: postId } = req.params;
    // ✅ parentId-কে req.body থেকে নেওয়া হচ্ছে
    const { content, stickerUrl, parentId } = req.body;
    const { email } = req.decoded;

    try {
        const { usersCollection, postsCollection, commentsCollection, notificationsCollection } = getCollections();
        const user = await usersCollection.findOne({ email });
        const post = await postsCollection.findOne({ _id: getObjectId(postId) });
        if (!post) return res.status(404).send({ message: "Post not found." });

        const newComment = {
            postId: getObjectId(postId),
            authorId: user._id,
            authorInfo: { name: user.name, avatar: user.image },
            content,
            stickerUrl: stickerUrl || null,
            // ✅ parentId থাকলে সেটি ObjectId হিসেবে সেভ হবে, নাহলে null
            parentId: parentId ? getObjectId(parentId) : null,
            reactions: {}, // রিপ্লাইয়ের জন্যও রিয়্যাকশন ফিল্ড যোগ করা হলো
            whoReacted: [],
            createdAt: new Date()
        };
        
        const commentResult = await commentsCollection.insertOne(newComment);
        const savedComment = await commentsCollection.findOne({_id: commentResult.insertedId});

        // ✅ শুধুমাত্র টপ-লেভেল কমেন্ট (যার parentId নেই) পোস্টের মূল কমেন্ট লিস্টে যোগ হবে
        if (!parentId) {
            await postsCollection.updateOne(
                { _id: getObjectId(postId) },
                { $push: { comments: savedComment._id } }
            );
        }

        const io = req.app.get('socketio');
        io.emit('new_comment', savedComment);

        // --- নোটিফিকেশন লজিক অপরিবর্তিত ---
        if (!post.authorId.equals(user._id)) {
            const notification = {
                recipientId: post.authorId,
                senderInfo: { _id: user._id, name: user.name, avatar: user.image },
                type: 'comment',
                message: `${user.name} commented on your post.`,
                entityId: post._id,
                commentId: savedComment._id, 
                read: false,
                createdAt: new Date()
            };
            await notificationsCollection.insertOne(notification);
            io.emit('new_notification', notification);
        }

        res.status(201).send(savedComment);

    } catch (error) {
        console.error("Error creating comment:", error);
        res.status(500).send({ message: "Failed to create comment." });
    }
};
// ✅ একটি পোস্টের সকল কমেন্ট আনার ফাংশন
exports.getCommentsForPost = async (req, res) => {
    try {
        const { id: postId } = req.params;
        const { commentsCollection } = getCollections();
        
        const comments = await commentsCollection.find({ postId: getObjectId(postId) })
            .sort({ createdAt: -1 })
            .toArray();
            
        res.send(comments);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch comments." });
    }
};

// ✅ একটি নির্দিষ্ট পোস্ট আনার জন্য নতুন ফাংশন
exports.getPostById = async (req, res) => {
    try {
        const { id: postId } = req.params;
        const { postsCollection } = getCollections();
        const post = await postsCollection.findOne({ _id: getObjectId(postId) });

        if (!post) {
            return res.status(404).send({ message: "Post not found." });
        }
        res.send(post);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch post." });
    }
};