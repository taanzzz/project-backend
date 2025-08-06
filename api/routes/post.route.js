// 📁 File: api/routes/post.route.js

const express = require('express');
const router = express.Router();
const postController = require('../controllers/post.controller');
const { verifyToken } = require('../middlewares/auth.middleware');
const verifyPostAuthor = require('../middlewares/verifyPostAuthor'); // ✅ নতুন middleware ইম্পোর্ট করুন

// নতুন পোস্ট তৈরির জন্য রুট
// POST /api/posts
router.post('/', verifyToken, postController.createPost);

// সকল পোস্ট আনার জন্য রুট
// GET /api/posts
router.get('/', postController.getAllPosts);

// ✅ পোস্টে রিয়্যাকশন দেওয়ার রুটটি এখানে সঠিকভাবে লেখা হয়েছে
// PATCH /api/posts/:id/react
router.patch('/:id/react', verifyToken, postController.handleReaction);

// DELETE /api/posts/:id
router.delete('/:id', verifyToken, verifyPostAuthor, postController.deletePost);

// ✅ পোস্ট এডিট করার রুট
// PATCH /api/posts/:id
router.patch('/:id', verifyToken, verifyPostAuthor, postController.updatePost);

// ✅ পোস্টের প্রাইভেসি পরিবর্তনের রুট
// PATCH /api/posts/:id/privacy
router.patch('/:id/privacy', verifyToken, verifyPostAuthor, postController.updatePostPrivacy);

// ✅ একটি পোস্টের সকল কমেন্ট আনার রুট
// GET /api/posts/:id/comments
router.get('/:id/comments', verifyToken, postController.getCommentsForPost);

// ✅ একটি পোস্টে নতুন কমেন্ট করার রুট
// POST /api/posts/:id/comment
router.post('/:id/comment', verifyToken, postController.createComment);

// ✅ একটি নির্দিষ্ট পোস্ট আনার জন্য নতুন রুট
// GET /api/posts/:id
router.get('/:id', verifyToken, postController.getPostById);

// 🔔 ভবিষ্যতে একটি নির্দিষ্ট পোস্ট আনার জন্য এই রুটটি ব্যবহার করা হবে
// router.get('/:id', postController.getPostById);

module.exports = router;