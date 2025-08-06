// 📁 File: index.js

const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { connectDB, getCollections, getObjectId } = require("./config/db"); // ✅ getCollections ও getObjectId ইম্পোর্ট করুন

const http = require('http');
const { Server } = require("socket.io");

const authRoutes = require('./api/routes/auth.route.js');
const userRoutes = require('./api/routes/user.route.js');
const contentRoutes = require('./api/routes/content.route.js');
const postRoutes = require('./api/routes/post.route.js');
const messageRoutes = require('./api/routes/message.route.js');
const notificationRoutes = require('./api/routes/notification.route.js');
const gameRoutes = require('./api/routes/game.route.js');
const commentRoutes = require('./api/routes/comment.route.js');
const bookmarkRoutes = require('./api/routes/bookmark.route.js');
const feedbackRoutes = require('./api/routes/feedback.route.js');
const mindfulnessRoutes = require('./api/routes/mindfulness.route.js');
const productRoutes = require('./api/routes/product.route.js');
const reviewRoutes = require('./api/routes/review.route.js');
const paymentRoutes = require('./api/routes/payment.route.js');
const noteRoutes = require('./api/routes/note.route.js');

const app = express();
const port = process.env.PORT || 5000;

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: ["http://localhost:5173", process.env.FRONTEND_LIVE_URL].filter(Boolean),
        methods: ["GET", "POST", "PATCH", "DELETE"],
        credentials: true
    }
});

app.use(cors({
    origin: ["http://localhost:5173", process.env.FRONTEND_LIVE_URL].filter(Boolean),
    credentials: true,
}));
app.use(express.json());


// --- ✅ নতুন এবং উন্নত Socket.IO লজিক ---
let activeUsers = []; // অ্যাক্টিভ ইউজারদের তালিকা

const addUser = (userId, socketId) => {
    // যদি ইউজার আগে থেকেই তালিকায় না থাকে, তবেই যোগ করা হবে
    !activeUsers.some(user => user.userId === userId) &&
        activeUsers.push({ userId, socketId });
};

const removeUser = (socketId) => {
    activeUsers = activeUsers.filter(user => user.socketId !== socketId);
};

const getUser = (userId) => {
    return activeUsers.find(user => user.userId === userId);
};


io.on('connection', (socket) => {
  console.log('✅ A user connected:', socket.id);
  
  // ব্যবহারকারী কানেক্ট হলে তার আইডি তালিকায় যোগ করা
  socket.on('addUser', (userId) => {
      addUser(userId, socket.id);
      io.emit('getUsers', activeUsers); // সকল ক্লায়েন্টকে নতুন তালিকা পাঠানো
  });

  // ক্লায়েন্ট থেকে মেসেজ এলে সেটি ডেটাবেসে সেভ করা এবং প্রাপকের কাছে পাঠানো
  socket.on('sendMessage', async ({ senderId, recipientId, content, conversationId, createdAt }) => {
      try {
        const { messagesCollection, conversationsCollection } = getCollections();
        
        const newMessage = {
            conversationId: getObjectId(conversationId),
            senderId: getObjectId(senderId),
            recipientId: getObjectId(recipientId),
            content,
            status: 'sent',
            createdAt: new Date(createdAt)
        };
        const result = await messagesCollection.insertOne(newMessage);
        const savedMessage = await messagesCollection.findOne({_id: result.insertedId});

        await conversationsCollection.updateOne(
            { _id: getObjectId(conversationId) },
            { $set: { lastMessage: content, updatedAt: new Date(createdAt) } }
        );

        // প্রাপকের কাছে রিয়েল-টাইমে মেসেজ পাঠানো
        const recipientSocket = getUser(recipientId);
        if (recipientSocket) {
            io.to(recipientSocket.socketId).emit('new_message', savedMessage);
        }
        // প্রেরকের কাছেও নিশ্চিতকরণ হিসেবে মেসেজ পাঠানো
        io.to(socket.id).emit('new_message', savedMessage);
      } catch (error) {
          console.error("Socket send message error:", error);
      }
  });

  // ব্যবহারকারী ডিসকানেক্ট হলে তালিকা থেকে মুছে ফেলা
  socket.on('disconnect', () => {
    console.log('❌ User disconnected:', socket.id);
    removeUser(socket.id);
    io.emit('getUsers', activeUsers); // সকল ক্লায়েন্টকে আপডেট তালিকা পাঠানো
  });
});


async function startServer() {
    try {
        await connectDB();
        app.set('socketio', io);

        // API Routes
        app.use('/api/auth', authRoutes);
        app.use('/api/users', userRoutes);
        app.use('/api/content', contentRoutes);
        app.use('/api/posts', postRoutes);
        app.use('/api/messages', messageRoutes);
        app.use('/api/notifications', notificationRoutes);
        app.use('/api/games', gameRoutes);
        app.use('/api/comments', commentRoutes);
        app.use('/api/bookmarks', bookmarkRoutes);
        app.use('/api/feedbacks', feedbackRoutes);
        app.use('/api/mindfulness', mindfulnessRoutes);
        app.use('/api/products', productRoutes);
        app.use('/api/reviews', reviewRoutes);
        app.use('/api/payment', paymentRoutes);
        app.use('/api/notes', noteRoutes);



        app.get("/", (req, res) => {
            res.send("<h1>Project Bodhi Server is Up and Running! 🧘</h1>");
        });

        server.listen(port, () => {
            console.log(`🚀 Server with Socket.IO is live at http://localhost:${port}`);
        });
    } catch (err) {
        console.error("❌ Failed to start server:", err);
        process.exit(1);
    }
}

startServer();