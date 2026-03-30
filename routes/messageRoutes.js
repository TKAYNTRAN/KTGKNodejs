const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = uuidv4();
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// Middleware to get current user ID (you should implement proper authentication)
const getCurrentUserId = (req) => {
  // For now, we'll use a header or query param
  // In production, use JWT or session-based auth
  return req.headers['x-user-id'] || req.query.currentUserId || 'user1';
};

// GET /user/:userID - Get all messages between current user and specified user
router.get('/user/:userID', async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { userID } = req.params;

    // Find all messages between the two users
    const messages = await Message.find({
      $or: [
        { from: currentUserId, to: userID },
        { from: userID, to: currentUserId }
      ]
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      data: messages,
      count: messages.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching messages',
      error: error.message
    });
  }
});

// POST / - Send a new message (text or file)
router.post('/', upload.single('file'), async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);
    const { to, type, content } = req.body;

    if (!to) {
      return res.status(400).json({
        success: false,
        message: 'Recipient (to) is required'
      });
    }

    let messageContent;

    if (type === 'file' && req.file) {
      // File upload case
      messageContent = {
        type: 'file',
        content: `/uploads/${req.file.filename}`
      };
    } else if (type === 'text' && content) {
      // Text message case
      messageContent = {
        type: 'text',
        content: content
      };
    } else {
      return res.status(400).json({
        success: false,
        message: 'Invalid message type or missing content'
      });
    }

    const newMessage = new Message({
      from: currentUserId,
      to: to,
      contentMessage: messageContent
    });

    const savedMessage = await newMessage.save();

    res.status(201).json({
      success: true,
      data: savedMessage,
      message: 'Message sent successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error sending message',
      error: error.message
    });
  }
});

// GET / - Get last message from each conversation
router.get('/', async (req, res) => {
  try {
    const currentUserId = getCurrentUserId(req);

    // Aggregate to get the latest message from each conversation partner
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { from: currentUserId },
            { to: currentUserId }
          ]
        }
      },
      {
        $addFields: {
          conversationPartner: {
            $cond: {
              if: { $eq: ['$from', currentUserId] },
              then: '$to',
              else: '$from'
            }
          }
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: '$conversationPartner',
          lastMessage: { $first: '$$ROOT' }
        }
      },
      {
        $replaceRoot: { newRoot: '$lastMessage' }
      },
      {
        $sort: { createdAt: -1 }
      }
    ]);

    res.json({
      success: true,
      data: conversations,
      count: conversations.length
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error fetching conversations',
      error: error.message
    });
  }
});

module.exports = router;
