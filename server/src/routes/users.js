const router = require('express').Router();
const User = require('../models/User');
const auth = require('../middleware/auth');
const path = require('path');

// Get user profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Update user profile
router.patch('/profile', auth, async (req, res) => {
  try {
    const updates = req.body;
    delete updates.password; // Don't allow password updates through this route

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { $set: updates },
      { new: true }
    ).select('-password');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Only return the updated organizationDetails object
    res.json({ organizationDetails: user.organizationDetails });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Search users by name or email
router.get('/search', auth, async (req, res) => {
  try {
    const q = req.query.q || '';
    if (!q.trim()) return res.json([]);
    const regex = new RegExp(q, 'i');
    const users = await User.find({
      $and: [
        { _id: { $ne: req.user.id } },
        { $or: [ { name: regex }, { email: regex } ] }
      ]
    }).select('_id name email role organizationDetails');
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Get all users (for suggestions)
router.get('/', auth, async (req, res) => {
  try {
    const users = await User.find().select('_id name about avatar role organizationDetails');
    // Add a displayName property for frontend search
    const usersWithDisplayName = users.map(u => ({
      ...u._doc,
      displayName: u.name || (u.organizationDetails && u.organizationDetails.name) || '',
    }));
    res.json(usersWithDisplayName);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get current user's followers
router.get('/followers', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('followers');
    res.json(user.followers || []);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get current user's following
router.get('/following', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('following');
    res.json(user.following || []);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Follow a user
router.post('/follow/:id', auth, async (req, res) => {
  try {
    const userToFollow = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user.id);

    if (!userToFollow || !currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent duplicate follows
    if (currentUser.following.some(u => u._id.equals(userToFollow._id))) {
      return res.status(400).json({ message: 'Already following' });
    }

    // Add to following
    currentUser.following.push({
      _id: userToFollow._id,
      name: userToFollow.name || (userToFollow.organizationDetails && userToFollow.organizationDetails.name) || '',
      about: userToFollow.about || (userToFollow.organizationDetails && userToFollow.organizationDetails.description) || '',
      avatar: userToFollow.avatar || (userToFollow.organizationDetails && userToFollow.organizationDetails.logoUrl) || ''
    });

    // Add to followed user's followers
    userToFollow.followers.push({
      _id: currentUser._id,
      name: currentUser.name || (currentUser.organizationDetails && currentUser.organizationDetails.name) || '',
      about: currentUser.about || (currentUser.organizationDetails && currentUser.organizationDetails.description) || '',
      avatar: currentUser.avatar || (currentUser.organizationDetails && currentUser.organizationDetails.logoUrl) || ''
    });

    await currentUser.save();
    await userToFollow.save();

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Unfollow a user (remove from current user's following and from target's followers)
router.delete('/follow/:id', auth, async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user.id);

    if (!targetUser || !currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Remove target from current user's following
    currentUser.following = (currentUser.following || []).filter(u => !u._id.equals(targetUser._id));

    // Remove current user from target's followers
    targetUser.followers = (targetUser.followers || []).filter(u => !u._id.equals(currentUser._id));

    await currentUser.save();
    await targetUser.save();

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Remove a follower (kick someone from my followers, and remove me from their following)
router.delete('/followers/:id', auth, async (req, res) => {
  try {
    const followerUser = await User.findById(req.params.id);
    const currentUser = await User.findById(req.user.id);

    if (!followerUser || !currentUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Remove follower from my followers
    currentUser.followers = (currentUser.followers || []).filter(u => !u._id.equals(followerUser._id));

    // Remove me from their following
    followerUser.following = (followerUser.following || []).filter(u => !u._id.equals(currentUser._id));

    await currentUser.save();
    await followerUser.save();

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router; 