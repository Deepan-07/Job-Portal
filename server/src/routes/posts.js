const router = require('express').Router();
const Post = require('../models/Post');
const auth = require('../middleware/auth');
const multer = require('multer');
const path = require('path');

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Create a post
router.post('/', auth, upload.single('image'), async (req, res) => {
  console.log('Received new post request.');
  console.log('User ID:', req.user.id);
  console.log('Request Body:', req.body);
  console.log('Request File:', req.file);

  try {
    const postData = {
      user: req.user.id,
      text: req.body.text || '',
      imageUrl: req.file ? `/uploads/${req.file.filename}` : undefined
    };
    
    console.log('Attempting to create post with data:', postData);
    const post = new Post(postData);
    console.log('Post object created, attempting to save...');
    
    const savedPost = await post.save();
    
    console.log('Post saved successfully:', savedPost);
    res.status(201).json(savedPost);

  } catch (err) {
    console.error('!!!!!!!!!! ERROR CREATING POST !!!!!!!!!!');
    console.error('Error Name:', err.name);
    console.error('Error Message:', err.message);
    console.error('Full Error Object:', err);
    console.error('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!');
    res.status(500).json({ message: 'Server error while creating post.', error: err.message });
  }
});

// Get all posts (latest first)
router.get('/', auth, async (req, res) => {
  try {
    const posts = await Post.find()
      .populate('user', 'name avatar organizationDetails')
      .populate({
        path: 'comments.user',
        select: 'name avatar organizationDetails'
      })
      .sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get all posts by a specific user (latest first)
router.get('/user/:userId', auth, async (req, res) => {
  try {
    const posts = await Post.find({ user: req.params.userId })
      .populate('user', 'name avatar organizationDetails')
      .populate({
        path: 'comments.user',
        select: 'name avatar organizationDetails'
      })
      .sort({ createdAt: -1 });
    res.json(posts);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Like a post
router.post('/:id/like', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post.likes.includes(req.user.id)) {
      post.likes.push(req.user.id);
      await post.save();
    }
    res.json({ likes: post.likes.length });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Comment on a post
router.post('/:id/comment', auth, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    post.comments.push({
      user: req.user.id,
      text: req.body.text
    });
    await post.save();
    res.json(post.comments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router; 