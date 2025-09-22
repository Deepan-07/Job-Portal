require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

// Allow requests from your frontend (adjust the origin if needed)
app.use(cors({
  origin: 'http://localhost:3000',  // Change if your frontend runs on a different port
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  credentials: true,
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json()); // For parsing JSON request bodies

// Your MongoDB connection string
const MONGODB_URI = 'mongodb+srv://Deepan07:9QAoqvSqc7Su2VJh@cluster0.cysf13h.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0';

// Connect to MongoDB
mongoose.connect(MONGODB_URI, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// Example simple route
app.get('/', (req, res) => {
  res.send('InternHub Backend API is running!');
});

app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/jobs', require('./src/routes/jobs'));
app.use('/api/users', require('./src/routes/users'));
app.use('/api/posts', require('./src/routes/posts'));
app.use('/api/messages', require('./src/routes/messages'));
app.use('/uploads', express.static(__dirname + '/uploads'));

// Start the server
const PORT = 5005;  // or process.env.PORT if you want env support
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
});
