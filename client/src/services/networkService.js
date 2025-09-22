import axios from 'axios';

// Single source of truth for API URL
export const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5005/api';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token'); // Or however you store your auth token
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Add response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error('API Error:', {
      status: error.response?.status,
      message: error.response?.data?.message || error.message,
      endpoint: error.config?.url
    });
    return Promise.reject(error);
  }
);

export const networkService = {
  // Get all registered accounts (users and organizations)
  async getAllAccounts() {
    try {
      const response = await api.get('/accounts');
      console.log('getAllAccounts response:', response.data); // Debug log
      return response.data;
    } catch (error) {
      console.error('Error fetching accounts:', error);
      throw error;
    }
  },

  // Get user's followers
  async getFollowers(userId) {
    try {
      const response = await api.get(`/users/${userId}/followers`);
      console.log('getFollowers response:', response.data); // Debug log
      return response.data;
    } catch (error) {
      console.error('Error fetching followers:', error);
      throw error;
    }
  },

  // Get accounts the user is following
  async getFollowing(userId) {
    try {
      const response = await api.get(`/users/${userId}/following`);
      console.log('getFollowing response:', response.data); // Debug log
      return response.data;
    } catch (error) {
      console.error('Error fetching following:', error);
      throw error;
    }
  },

  // Follow an account
  async followAccount(userId, accountId) {
    try {
      const response = await api.post(`/users/${userId}/follow`, { accountId });
      console.log('followAccount response:', response.data); // Debug log
      return response.data;
    } catch (error) {
      console.error('Error following account:', error);
      throw error;
    }
  },

  // Unfollow an account
  async unfollowAccount(userId, accountId) {
    try {
      const response = await api.delete(`/users/${userId}/follow/${accountId}`);
      console.log('unfollowAccount response:', response.data); // Debug log
      return response.data;
    } catch (error) {
      console.error('Error unfollowing account:', error);
      throw error;
    }
  }
};

// Job and Application APIs
export const jobService = {
  // Organization: Get jobs posted by the logged-in organization
  async getCompanyJobs() {
    const res = await api.get('/jobs/company');
    return res.data;
  },
  // Organization: Create a new job
  async createJob(jobData) {
    const res = await api.post('/jobs', jobData);
    return res.data;
  },
  // Organization: Update a job
  async updateJob(jobId, jobData) {
    const res = await api.patch(`/jobs/${jobId}`, jobData);
    return res.data;
  },
  // Organization: Delete a job
  async deleteJob(jobId) {
    const res = await api.delete(`/jobs/${jobId}`);
    return res.data;
  },
  // Organization: Get applicants for a job
  async getJobApplicants(jobId) {
    const res = await api.get(`/jobs/${jobId}/applicants`);
    return res.data;
  },
  // Organization: Update applicant status (viewed/rejected)
  async updateApplicantStatus(jobId, studentId, status) {
    const res = await api.patch(`/jobs/${jobId}/applicants/${studentId}`, { status });
    return res.data;
  },
  // Candidate: Get all jobs
  async getAllJobs() {
    const res = await api.get('/jobs');
    return res.data;
  },
  // Candidate: Get job details
  async getJob(jobId) {
    const res = await api.get(`/jobs/${jobId}`);
    return res.data;
  },
  // Candidate: Apply for a job
  async applyJob(jobId, resumeFile) {
    if (resumeFile) {
      const formData = new FormData();
      formData.append('resume', resumeFile);
      const res = await api.post(`/jobs/${jobId}/apply`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return res.data;
    } else {
      const res = await api.post(`/jobs/${jobId}/apply`);
      return res.data;
    }
  },
  // Student: Get applied jobs
  async getAppliedJobs() {
    const res = await api.get('/jobs/applied');
    return res.data;
  }
}; 