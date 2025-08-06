// 📁 File: config/db.js

const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
require("dotenv").config();

const client = new MongoClient(process.env.MONGODB_URI, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

let db;
const collections = {};

const connectDB = async () => {
  try {
    await client.connect();
    db = client.db("ProjectBodhiDB");

    // Initialize all collections for your new project
    collections.usersCollection = db.collection("users");
    collections.contentCollection = db.collection("content"); // For e-books/audiobooks
    collections.enrollmentsCollection = db.collection("enrollments");
    // ✅ এই দুটি নতুন লাইন যোগ করুন
    collections.postsCollection = db.collection("posts"); // For community posts
    collections.commentsCollection = db.collection("comments"); // For comments on posts
    
collections.conversationsCollection = db.collection("conversations");
collections.messagesCollection = db.collection("messages");
collections.notificationsCollection = db.collection("notifications");
collections.gamesCollection = db.collection("games");
collections.feedbacksCollection = db.collection("feedbacks");
collections.mindfulnessCollection = db.collection("mindfulness_content");
collections.productsCollection = db.collection("products");
collections.ordersCollection = db.collection("orders");
collections.reviewsCollection = db.collection("reviews");
collections.bookmarksCollection = db.collection("bookmarks");
collections.notesCollection = db.collection("notes");


    
    console.log("✅ MongoDB for Project Bodhi is successfully connected!");
  } catch (err) {
    console.error("❌ MongoDB connection error:", err);
    throw err;
  }
};

const getCollections = () => collections;
const getObjectId = (id) => new ObjectId(id);

module.exports = { connectDB, getCollections, getObjectId };