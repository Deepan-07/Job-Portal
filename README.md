# InternHub - MERN Stack Application

A full-stack web application for connecting students with internship opportunities, built with the MERN stack (MongoDB, Express.js, React, Node.js).

## Features

- User authentication (login/register)
- Role-based access (students, employers, admin)
- Job posting and management
- Profile management
- Responsive design for mobile and desktop

## Project Structure

```
.
├── client/                 # React frontend
│   ├── public/            # Static files
│   └── src/
│       ├── components/    # Reusable components
│       ├── context/       # React context
│       ├── pages/        # Page components
│       └── styles/       # CSS modules
└── server/                # Express backend
    └── src/
        ├── models/       # MongoDB models
        ├── routes/       # API routes
        └── middleware/   # Custom middleware
```

## Prerequisites

- Node.js (v14 or higher)
- MongoDB
- npm or yarn

## Getting Started

1. Clone the repository
2. Install dependencies:
   ```bash
   # Install server dependencies
   cd server
   npm install

   # Install client dependencies
   cd ../client
   npm install
   ```

3. Create a `.env` file in the server directory:
   ```
   PORT=5000
   MONGODB_URI=mongodb://localhost:27017/internhub
   JWT_SECRET=your_jwt_secret_here
   ```

4. Create a `.env` file in the client directory:
   ```
   REACT_APP_API_URL=http://localhost:5000/api
   ```

5. Start the development servers:
   ```bash
   # Start the backend server
   cd server
   npm run dev

   # In a new terminal, start the frontend
   cd client
   npm start
   ```

6. Open [http://localhost:3000](http://localhost:3000) in your browser

## API Endpoints

### Authentication
- POST `/api/auth/register` - Register a new user
- POST `/api/auth/login` - Login user
- GET `/api/auth/user` - Get current user

### Jobs
- GET `/api/jobs` - Get all jobs
- GET `/api/jobs/:id` - Get single job
- POST `/api/jobs` - Create job (employers only)
- PATCH `/api/jobs/:id` - Update job
- DELETE `/api/jobs/:id` - Delete job

### Users
- GET `/api/users/profile` - Get user profile
- PATCH `/api/users/profile` - Update user profile
- GET `/api/users` - Get all users (admin only)

## Technologies Used

### Frontend
- React
- React Router
- CSS Modules
- Axios

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License. 