const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Register user
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role, organization } = req.body;

    // Check if user already exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      role,
      ...(role === 'organization ' ? { organization } : {})
    });

    // Create token
    const token = jwt.sign(
      { id: user._id },
      'Deepan@2004',
      { expiresIn: '30d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        ...(user.role === 'organization ' ? { organization: user.organization } : {})
      }
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Error registering user', error: error.message });
  }
});

// Login user
router.post('/login', async (req, res) => {
  try {
    const { email, password, role } = req.body;
    console.log('Login attempt:', { email, role }); // Log login attempt

    // Validate input
    if (!email || !password || !role) {
      console.log('Missing required fields:', { email: !!email, password: !!password, role: !!role });
      return res.status(400).json({ message: 'Please enter all required fields' });
    }

    // Check if user exists
    const user = await User.findOne({ email }).select('+password');
    console.log('User found:', !!user); // Log if user was found

    if (!user) {
      console.log('No user found with email:', email);
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if role matches
    console.log('Role check:', { provided: role, stored: user.role }); // Log role comparison
    if (user.role !== role) {
      console.log('Role mismatch:', { provided: role, stored: user.role });
      return res.status(401).json({ message: 'Invalid role for this account' });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    console.log('Password match:', isMatch); // Log password match result

    if (!isMatch) {
      console.log('Password does not match');
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Create token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || 'Deepan@2004',
      { expiresIn: '1d' }
    );

    console.log('Login successful for user:', user._id); // Log successful login

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        ...(user.role === 'organization ' ? { company: user.organization } : {})
      }
    });
  } catch (err) {
    console.error('Login error:', err); // Log any errors
    res.status(500).json({ message: 'Error logging in', error: err.message });
  }
});

// Get current user
router.get('/user', async (req, res) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return res.status(401).json({ message: 'No token provided' });
    }

    const decoded = jwt.verify(token, 'Deepan@2004');
    const user = await User.findById(decoded.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      ...(user.role === 'organization ' ? { organization: user.organization } : {})
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(401).json({ message: 'Invalid token' });
  }
});

module.exports = router; 