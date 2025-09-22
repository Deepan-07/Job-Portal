const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const User = require('../models/User');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Multer setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// File/Audio upload endpoint
router.post('/upload', auth, upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl });
});

// Get all conversations for the logged-in user
router.get('/conversations', auth, async (req, res) => {
  try {
    // Find all users the current user has messaged or received messages from
    const sent = await Message.find({ sender: req.user.id }).distinct('receiver');
    const received = await Message.find({ receiver: req.user.id }).distinct('sender');
    const userIds = Array.from(new Set([...sent, ...received])).filter(id => id !== req.user.id);
    const users = await User.find({ _id: { $in: userIds } }).select('_id name email role');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all messages between logged-in user and another user
router.get('/:userId', auth, async (req, res) => {
  console.log('Fetching messages with user:', req.params.userId);
  try {
    const messages = await Message.find({
      $or: [
        { sender: req.user.id, receiver: req.params.userId },
        { sender: req.params.userId, receiver: req.user.id }
      ]
    }).sort('timestamp');
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Send a message
router.post('/', auth, async (req, res) => {
  try {
    const { receiver, content, type, filename } = req.body;
    if (!receiver || !content) return res.status(400).json({ error: 'Receiver and content required' });
    const message = new Message({
      sender: req.user.id,
      receiver,
      content,
      type: type || 'text',
      filename: filename || undefined,
    });
    await message.save();
    res.status(201).json(message);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete a message
router.delete('/:id', auth, async (req, res) => {
  try {
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ error: 'Message not found' });
    // Only allow sender to delete
    if (msg.sender.toString() !== req.user.id) return res.status(403).json({ error: 'Not authorized' });
    await msg.deleteOne();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router; 