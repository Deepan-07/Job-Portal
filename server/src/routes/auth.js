const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

// Register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, organizationDetails } = req.body;
    console.log('Registration attempt:', { email, role });

    if (role === 'organization') {
      // Validate organization fields
      if (!organizationDetails || !organizationDetails.name || !organizationDetails.email || !password) {
        return res.status(400).json({ message: 'Please enter all required fields' });
      }
      // Check if organization email already exists
      const existingUser = await User.findOne({ 'organizationDetails.email': organizationDetails.email });
      if (existingUser) {
        return res.status(400).json({ message: 'Organization already exists' });
      }
      
      // Create new organization user - let the User model handle password hashing
      const newUser = new User({
        email: organizationDetails.email,
        password,
        role,
        organizationDetails
      });
      const savedUser = await newUser.save();
      console.log('Organization user created:', savedUser._id);
      
      // Create token
      const token = jwt.sign(
        { id: savedUser._id, role: savedUser.role },
        process.env.JWT_SECRET || 'Deepan@2004',
        { expiresIn: '1d' }
      );
      return res.json({
        token,
        user: {
          id: savedUser._id,
          role: savedUser.role,
          organizationDetails: savedUser.organizationDetails
        }
      });
    } else {
      // Validate candidate fields
      if (!name || !email || !password) {
        return res.status(400).json({ message: 'Please enter all required fields' });
      }
      // Check if candidate email already exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(400).json({ message: 'User already exists' });
      }
      
      // Create new candidate user - let the User model handle password hashing
      const newUser = new User({
        name,
        email,
        password, // The User model will hash this
        role
      });
      const savedUser = await newUser.save();
      console.log('Candidate user created:', savedUser._id);
      
      // Create token
      const token = jwt.sign(
        { id: savedUser._id, role: savedUser.role },
        process.env.JWT_SECRET || 'Deepan@2004',
        { expiresIn: '1d' }
      );
      return res.json({
        token,
        user: {
          id: savedUser._id,
          name: savedUser.name,
          email: savedUser.email,
          role: savedUser.role
        }
      });
    }
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ message: 'Error registering user', error: err.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    console.log('Login attempt with:', { email, role });

    // Validate input
    if (!email || !password || !role) {
      console.log('Missing required fields:', { email: !!email, password: !!password, role: !!role });
      return res.status(400).json({ message: 'Please enter all required fields' });
    }

    // Find user based on role
    let user;
    if (role === 'organization') {
      console.log('Searching for organization user with email:', email);
      user = await User.findOne({ 'organizationDetails.email': email }).select('+password');
    } else {
      console.log('Searching for candidate user with email:', email);
      user = await User.findOne({ email }).select('+password');
    }
    
    console.log('User search result:', user ? 'User found' : 'No user found');

    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check if role matches
    console.log('Checking role match:', { provided: role, stored: user.role });
    if (user.role !== role) {
      return res.status(400).json({ message: 'Invalid role for this account' });
    }

    // Check password
    console.log('Checking password...');
    const isMatch = await user.matchPassword(password);
    console.log('Password match result:', isMatch);

    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Create token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || 'Deepan@2004',
      { expiresIn: '1d' }
    );

    console.log('Login successful, sending response');
    res.json({
      token,
      user: {
        id: user._id,
        name: user.role === 'organization' ? user.organizationDetails.name : user.name,
        email: user.role === 'organization' ? user.organizationDetails.email : user.email,
        role: user.role,
        ...(user.role === 'organization' ? { organizationDetails: user.organizationDetails } : {})
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ message: 'Error logging in', error: err.message });
  }
});

// Get user data
router.get('/user', auth, async (req, res) => {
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

module.exports = router; 