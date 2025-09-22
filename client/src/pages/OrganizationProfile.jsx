import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Users, MapPin, Building, Globe, X, Briefcase, Code, Heart, MessageCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { API_URL } from '../services/networkService';
import styles from '../styles/Profile.module.css';
import homeStyles from '../styles/Home.module.css';
import axios from 'axios';

// Create axios instance with default config
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true // Add this to ensure cookies are sent
});

// Add request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    console.log('Request config:', { 
      url: config.url, 
      method: config.method,
      headers: config.headers
    }); // Debug log
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Add response interceptor for better error handling
api.interceptors.response.use(
  (response) => {
    console.log('Response:', response.status, response.data); // Debug log
    return response;
  },
  (error) => {
    console.error('Response interceptor error:', {
      status: error.response?.status,
      data: error.response?.data,
      message: error.message
    });
    return Promise.reject(error);
  }
);

const companyUser = {
  name: 'TechCorp',
  industry: 'Technology',
  location: 'San Francisco, CA',
  description: 'Leading technology company focused on innovation and growth',
  followers: 5000,
  website: 'www.techcorp.com',
  founded: 2010,
  size: '501-1,000 employees',
  specializations: [
    'Software Development',
    'Cloud Computing',
    'Machine Learning',
    'Web Development',
    'Mobile Apps',
  ],
};

const companyJobs = [
  {
    id: 'job1',
    title: 'Frontend Developer Intern',
    location: 'San Francisco, CA',
    duration: '3-6 months',
    description:
      "Join our team to work on cutting-edge web applications using React, TypeScript, and modern frontend technologies. You'll be part of an agile team developing user interfaces for our flagship products.",
    skills: ['React', 'TypeScript', 'CSS'],
    postedDate: 'about 1 year ago',
  },
];

const OrganizationProfile = () => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [activeTab, setActiveTab] = useState('profile');

  const initialCompanyData = {
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    website: '',
    location: '',
    industry: '',
    size: '',
    yearFounded: '',
    description: '',
    logoUrl: '',
    specializations: [],
    recruiterDetails: {
      name: user?.name || '',
      email: user?.email || '',
      role: ''
    }
  };

  const [companyData, setCompanyData] = useState(initialCompanyData);
  const [newSpecialization, setNewSpecialization] = useState('');
  const [userPosts, setUserPosts] = useState([]);

  useEffect(() => {
    const fetchCompanyData = async () => {
      try {
        const response = await api.get('/users/profile');
        console.log('GET response:', response.data);
        if (response.data?.organizationDetails) {
          setCompanyData(prev => ({
            ...initialCompanyData,
            ...response.data.organizationDetails
          }));
        }
      } catch (error) {
        console.error('Error fetching company profile:', error);
      }
    };

    if (user?._id) {
      fetchCompanyData();
    }
  }, [user]);

  useEffect(() => {
    const fetchUserPosts = async () => {
      if (activeTab === 'posts' && user?._id) {
        try {
          const res = await api.get(`/posts/user/${user._id}`);
          setUserPosts(res.data);
        } catch (err) {
          setUserPosts([]);
        }
      }
    };
    fetchUserPosts();
  }, [activeTab, user]);

  const handleSave = async () => {
    try {
      setIsSaving(true);
      setSaveSuccess(false);
      // Validate required fields
      if (!companyData.name || !companyData.email) {
        alert('Company name and email are required');
        setIsSaving(false);
        return;
      }
      const response = await api.patch('/users/profile', {
        organizationDetails: companyData
      });
      console.log('PATCH response:', response.data);
      if (response.data) {
        setCompanyData(response.data.organizationDetails || initialCompanyData);
        setSaveSuccess(true);
        setTimeout(() => {
          setIsEditing(false);
          setSaveSuccess(false);
        }, 1500);
      }
    } catch (error) {
      console.error('Error saving company profile:', error);
      let errorMessage = 'Failed to save profile. ';
      if (error.response) {
        errorMessage += `Server error: ${error.response.status} - ${error.response.data.message || 'Unknown error'}`;
      } else if (error.request) {
        errorMessage += 'No response received from server. Please check your internet connection.';
      } else {
        errorMessage += error.message || 'Unknown error occurred';
      }
      alert(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSpecialization = () => {
    if (!newSpecialization.trim()) return;
    
    setCompanyData(prev => ({
      ...prev,
      specializations: [...prev.specializations, newSpecialization.trim()]
    }));
    setNewSpecialization('');
  };

  const handleRemoveSpecialization = (index) => {
    setCompanyData(prev => ({
      ...prev,
      specializations: prev.specializations.filter((_, i) => i !== index)
    }));
  };

  if (!user) return null;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.avatar}>
          {companyData?.name?.charAt(0).toUpperCase() || 'C'}
        </div>
        <div className={styles.userInfo}>
          <h1>{companyData?.name}</h1>
          <p>{companyData?.industry}</p>
          <div className={styles.location}>
            {companyData?.location && <><MapPin size={16} /> {companyData.location}</>}
          </div>
        </div>
        <button
          type="button"
          className={`${styles.editButton} ${isSaving ? styles.saving : ''} ${saveSuccess ? styles.success : ''}`}
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          disabled={isSaving}
        >
          {isSaving ? (
            'Saving...'
          ) : saveSuccess ? (
            'Saved!'
          ) : isEditing ? (
            'Save Changes'
          ) : (
            'Edit Profile'
          )}
        </button>
      </div>

      <div className={styles.content}>
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === 'profile' ? styles.active : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            View Profile
          </button>
          <button
            className={`${styles.tab} ${activeTab === 'posts' ? styles.active : ''}`}
            onClick={() => setActiveTab('posts')}
          >
            Posts & Activity
          </button>
        </div>
        {activeTab === 'profile' ? (
          <div id="companyProfileForm">
            {/* Basic Company Details Section */}
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2>Basic Company Details</h2>
                <Building size={20} />
              </div>
              <div className={styles.sectionContent}>
                {isEditing ? (
                  <div className={styles.editForm}>
                    <div className={styles.formGroup}>
                      <label>Company Name *</label>
                      <input
                        type="text"
                        value={companyData.name}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          name: e.target.value
                        }))}
                        required
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Company Email *</label>
                      <input
                        type="email"
                        value={companyData.email}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          email: e.target.value
                        }))}
                        required
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Phone Number</label>
                      <input
                        type="tel"
                        value={companyData.phone}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          phone: e.target.value
                        }))}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Website URL</label>
                      <input
                        type="url"
                        value={companyData.website}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          website: e.target.value
                        }))}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Location</label>
                      <input
                        type="text"
                        value={companyData.location}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          location: e.target.value
                        }))}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Industry Type</label>
                      <input
                        type="text"
                        value={companyData.industry}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          industry: e.target.value
                        }))}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Company Size</label>
                      <select
                        value={companyData.size}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          size: e.target.value
                        }))}
                      >
                        <option value="">Select Size</option>
                        <option value="1-10">1-10 employees</option>
                        <option value="11-50">11-50 employees</option>
                        <option value="51-200">51-200 employees</option>
                        <option value="201-500">201-500 employees</option>
                        <option value="501-1000">501-1000 employees</option>
                        <option value="1000+">1000+ employees</option>
                      </select>
                    </div>
                    <div className={styles.formGroup}>
                      <label>Year Founded</label>
                      <input
                        type="number"
                        value={companyData.yearFounded}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          yearFounded: e.target.value
                        }))}
                        min="1800"
                        max={new Date().getFullYear()}
                      />
                    </div>
                  </div>
                ) : (
                  <div className={styles.detailsGrid}>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Company Name:</span>
                      <span>{companyData?.name || 'Not specified'}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Email:</span>
                      <span>{companyData?.email || 'Not specified'}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Phone:</span>
                      <span>{companyData?.phone || 'Not specified'}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Website:</span>
                      <span>
                        {companyData?.website ? (
                          <a href={companyData.website} target="_blank" rel="noopener noreferrer" className={styles.link}>
                            {companyData.website}
                          </a>
                        ) : 'Not specified'}
                      </span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Location:</span>
                      <span>{companyData?.location || 'Not specified'}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Industry:</span>
                      <span>{companyData?.industry || 'Not specified'}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Company Size:</span>
                      <span>{companyData?.size || 'Not specified'}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Founded:</span>
                      <span>{companyData?.yearFounded || 'Not specified'}</span>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Company Description Section */}
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2>Company Description</h2>
                <Briefcase size={20} />
              </div>
              <div className={styles.sectionContent}>
                {isEditing ? (
                  <div className={styles.editForm}>
                    <div className={styles.formGroup}>
                      <label>About Company</label>
                      <textarea
                        value={companyData.description}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          description: e.target.value
                        }))}
                        rows={5}
                        placeholder="Tell us about your company..."
                      />
                    </div>
                  </div>
                ) : (
                  <div className={styles.description}>
                    {companyData?.description || 'No description provided'}
                  </div>
                )}
              </div>
            </section>

            {/* Specializations Section */}
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2>Specializations</h2>
                <Code size={20} />
              </div>
              <div className={styles.skillsContainer}>
                <div className={styles.skillCategory}>
                  {isEditing && (
                    <div className={styles.addSkillForm}>
                      <input
                        type="text"
                        placeholder="Add a specialization"
                        value={newSpecialization}
                        onChange={(e) => setNewSpecialization(e.target.value)}
                        onKeyPress={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddSpecialization();
                          }
                        }}
                      />
                      <button type="button" onClick={handleAddSpecialization}>Add</button>
                    </div>
                  )}
                  <div className={styles.skillTags}>
                    {companyData?.specializations.map((spec, index) => (
                      <span key={index} className={styles.tag}>
                        {spec}
                        {isEditing && (
                          <button
                            className={styles.removeSkill}
                            onClick={() => handleRemoveSpecialization(index)}
                          >
                            <X size={12} />
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* Recruiter Details Section */}
            <section className={styles.section}>
              <div className={styles.sectionHeader}>
                <h2>Recruiter Details</h2>
                <Users size={20} />
              </div>
              <div className={styles.sectionContent}>
                {isEditing ? (
                  <div className={styles.editForm}>
                    <div className={styles.formGroup}>
                      <label>Recruiter Name</label>
                      <input
                        type="text"
                        value={companyData.recruiterDetails.name}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          recruiterDetails: { ...prev.recruiterDetails, name: e.target.value }
                        }))}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Recruiter Email</label>
                      <input
                        type="email"
                        value={companyData.recruiterDetails.email}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          recruiterDetails: { ...prev.recruiterDetails, email: e.target.value }
                        }))}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <label>Role/Designation</label>
                      <input
                        type="text"
                        value={companyData.recruiterDetails.role}
                        onChange={(e) => setCompanyData(prev => ({
                          ...prev,
                          recruiterDetails: { ...prev.recruiterDetails, role: e.target.value }
                        }))}
                      />
                    </div>
                  </div>
                ) : (
                  <div className={styles.detailsGrid}>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Recruiter Name:</span>
                      <span>{companyData?.recruiterDetails.name || 'Not specified'}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Recruiter Email:</span>
                      <span>{companyData?.recruiterDetails.email || 'Not specified'}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.label}>Role/Designation:</span>
                      <span>{companyData?.recruiterDetails.role || 'Not specified'}</span>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : (
          <div className={homeStyles.feed} style={{ marginTop: 32 }}>
            {userPosts.length === 0 ? (
              <div style={{ color: '#888', fontSize: 18, textAlign: 'center', marginTop: 40 }}>No posts yet.</div>
            ) : (
              userPosts.map(post => (
                <Post
                  key={post._id}
                  post={post}
                  showActions={true}
                />
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Post component (copied from Profile.jsx, with showActions prop)
const Post = ({ post, showActions }) => {
  const { user } = useAuth();
  const [openCommentBox, setOpenCommentBox] = useState(null);
  const [commentValue, setCommentValue] = useState('');
  const [comments, setComments] = useState(post.comments || []);
  const [likes, setLikes] = useState(post.likes || []);
  const [loading, setLoading] = useState(false);
  const postUser = post.user;
  const avatar = postUser?.avatar || postUser?.name?.charAt(0) || postUser?.organizationDetails?.name?.charAt(0) || 'U';
  const name = postUser?.name || postUser?.organizationDetails?.name || 'User';

  const handleLike = async () => {
    setLoading(true);
    try {
      await axios.post(`/api/posts/${post._id}/like`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setLikes(prev => user && prev.includes(user._id) ? prev.filter(id => id !== user._id) : [...prev, user._id]);
    } finally {
      setLoading(false);
    }
  };

  const handleComment = async () => {
    if (!commentValue) return;
    setLoading(true);
    try {
      await axios.post(`/api/posts/${post._id}/comment`, { text: commentValue }, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setComments(prev => [...prev, { user, text: commentValue }]);
      setCommentValue('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={homeStyles.post}>
      <div className={homeStyles.postHeader}>
        <div className={homeStyles.userAvatar}>{avatar}</div>
        <div className={homeStyles.postInfo}>
          <h4>{name}</h4>
        </div>
      </div>
      <div className={homeStyles.postContent}>
        <p>{post.text}</p>
        {post.imageUrl && <img src={post.imageUrl} alt="post" className={homeStyles.postImage} />}
      </div>
      <div className={homeStyles.postStats}>
        <span>{post.likes?.length || 0} likes</span>
        <span>•</span>
        <span>{post.comments?.length || 0} comments</span>
      </div>
      {showActions && (
        <div className={homeStyles.postActions}>
          <button className={homeStyles.actionButton} onClick={handleLike} disabled={loading}>
            <Heart size={16} />
            Like
          </button>
          <button
            className={homeStyles.actionButton}
            onClick={() => setOpenCommentBox(openCommentBox === post._id ? null : post._id)}
          >
            <MessageCircle size={16} />
            Comment
          </button>
        </div>
      )}
      {openCommentBox === post._id && (
        <div className={homeStyles.commentSection}>
          <button
            className={homeStyles.closeCommentButton}
            onClick={() => setOpenCommentBox(null)}
            style={{ float: 'right', background: 'none', border: 'none', fontSize: 18, cursor: 'pointer' }}
            aria-label="Close comments"
          >
            ×
          </button>
          <div className={homeStyles.commentsList}>
            {post.comments.map((comment, idx) => {
              const commenter = comment.user;
              if (!commenter) return null;
              const commenterAvatar = commenter.avatar || commenter.name?.charAt(0) || commenter.organizationDetails?.name?.charAt(0) || 'U';
              const commenterName = commenter.name || commenter.organizationDetails?.name || 'User';
              return (
                <div key={idx} className={homeStyles.commentItem}>
                  <div className={homeStyles.commenterAvatar}>{commenterAvatar}</div>
                  <div className={homeStyles.commentContent}>
                    <b>{commenterName}</b>
                    <p>{comment.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <input
              type="text"
              value={commentValue}
              onChange={e => setCommentValue(e.target.value)}
              placeholder="Write a comment..."
              className={homeStyles.commentInput}
            />
            <button onClick={handleComment} className={homeStyles.commentButton}>Post</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizationProfile;
