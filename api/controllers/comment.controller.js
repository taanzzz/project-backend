// 📁 File: api/controllers/comment.controller.js
const { getCollections, getObjectId } = require('../../config/db');

exports.handleCommentReaction = async (req, res) => {
    const { id: commentId } = req.params;
    const { reactionType } = req.body; // e.g., '👍', '❤️'
    const { email } = req.decoded;

    if (!reactionType) {
        return res.status(400).send({ message: 'Reaction type is required.' });
    }

    try {
        const { usersCollection, commentsCollection } = getCollections();
        const comment = await commentsCollection.findOne({ _id: getObjectId(commentId) });
        if (!comment) return res.status(404).send({ message: 'Comment not found.' });

        const userReactionIndex = (comment.whoReacted || []).findIndex(r => r.userEmail === email);
        let updateQuery = {};
        
        if (userReactionIndex > -1) {
            const existingReaction = comment.whoReacted[userReactionIndex];
            
            if (existingReaction.reactionType === reactionType) {
                // Undo Reaction
                updateQuery = {
                    $inc: { [`reactions.${reactionType}`]: -1 },
                    $pull: { whoReacted: { userEmail: email } }
                };
            } else {
                // Change Reaction
                updateQuery = {
                    $inc: {
                        [`reactions.${existingReaction.reactionType}`]: -1,
                        [`reactions.${reactionType}`]: 1
                    },
                    $set: { "whoReacted.$.reactionType": reactionType }
                };
            }
            await commentsCollection.updateOne({ _id: getObjectId(commentId), "whoReacted.userEmail": email }, updateQuery);
        } else {
            // New Reaction
            updateQuery = {
                $inc: { [`reactions.${reactionType}`]: 1 },
                $push: { whoReacted: { userEmail: email, reactionType: reactionType } }
            };
            await commentsCollection.updateOne({ _id: getObjectId(commentId) }, updateQuery, { upsert: true });
        }
        
        const updatedComment = await commentsCollection.findOne({ _id: getObjectId(commentId) });
        const io = req.app.get('socketio');
        io.emit('update_comment_reaction', updatedComment);

        res.status(200).send({ message: 'Comment reaction updated.' });
    } catch (error) {
        res.status(500).send({ message: 'Failed to update comment reaction.' });
    }
};

// ✅ একটি কমেন্টের সব রিপ্লাই আনার ফাংশন
exports.getRepliesForComment = async (req, res) => {
    try {
        const { id: commentId } = req.params;
        const { commentsCollection } = getCollections();
        
        const replies = await commentsCollection.find({ parentId: getObjectId(commentId) })
            .sort({ createdAt: 1 }) // পুরনো থেকে নতুন 순서ে
            .toArray();
            
        res.send(replies);
    } catch (error) {
        res.status(500).send({ message: "Failed to fetch replies." });
    }
};