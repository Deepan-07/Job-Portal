const axios = require('axios');
axios.get('http://localhost:5005/api/users/search?q=test', {
  headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjY4M2FiOTEwNzQxNzQzYjFjYjk4ZGZiOSIsInJvbGUiOiJjb21wYW55IiwiaWF0IjoxNzQ4Njc5MDYxLCJleHAiOjE3NDg3NjU0NjF9.lKyze4qusjp7qxJHqJHBZ7EydBjhAnMaMRAZuRZWSOc' }
}).then(res => console.log(res.data)).catch(err => console.error(err.response?.data || err)); 