import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { MapPin, Plus, Upload, Edit2, GithubIcon, Linkedin, Briefcase, GraduationCap, Code, Languages, FileText, X, Check, Heart, MessageCircle } from 'lucide-react';
import styles from '../styles/Profile.module.css';
import axios from 'axios';
import OrganizationProfile from './OrganizationProfile';
import { API_URL } from '../services/networkService';
import Home from './Home';
import homeStyles from '../styles/Home.module.css';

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
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

const CandidateProfile = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState('');
  const fileInputRef = useRef(null);
  const [newSkill, setNewSkill] = useState('');
  const [newProject, setNewProject] = useState({
    name: '',
    description: '',
    technologies: [],
    link: ''
  });
  const [userPosts, setUserPosts] = useState([]);

  const initialProfileData = {
    // Personal Details
    fullName: user?.name || '',
    email: '',
    mobile: '',
    dateOfBirth: '',
    gender: '',
    linkedinUrl: '',
    githubUrl: '',

    // Professional Details
    currentJobTitle: '',
    currentCompany: '',
    yearsOfExperience: '',
    jobLocation: '',
    preferredRoles: [], // Initialize as empty array

    // Educational Background
    highestQualification: '',
    degreeName: '',
    institution: '',
    yearOfPassing: '',
    gpa: '',

    // Skills
    technicalSkills: [], // Initialize as empty array
    softSkills: [], // Initialize as empty array
    languages: [], // Initialize as empty array

    // Projects
    projects: [], // Initialize as empty array

    // Job Preferences
    employmentType: [], // Initialize as empty array
    preferredLocations: [], // Initialize as empty array
    expectedSalaryRange: '',

    // Resume
    resumeUrl: null
  };

  const [profileData, setProfileData] = useState(initialProfileData);

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const response = await api.get('/users/profile');
        if (response.data) {
          setProfileData(prev => ({
            ...initialProfileData, // Use initialProfileData as base
            ...response.data,
            fullName: user.name
          }));
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      }
    };

    if (user?._id) {
      fetchProfileData();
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

      // Only validate email
      if (!profileData.email) {
        alert('Email is required');
        setIsSaving(false);
        return;
      }

      // Format the data for API, only including fields that have values
      const formattedData = {
        email: profileData.email, // Required field
        fullName: user?.name || '', // Always include name from auth
        
        // Optional fields - only include if they have values
        ...(profileData.mobile && { mobile: profileData.mobile }),
        ...(profileData.dateOfBirth && { 
          dateOfBirth: new Date(profileData.dateOfBirth).toISOString() 
        }),
        ...(profileData.gender && { gender: profileData.gender }),
        ...(profileData.linkedinUrl && { linkedinUrl: profileData.linkedinUrl }),
        ...(profileData.githubUrl && { githubUrl: profileData.githubUrl }),

        // Professional Details - only include if they have values
        ...(profileData.currentJobTitle && { currentJobTitle: profileData.currentJobTitle }),
        ...(profileData.currentCompany && { currentCompany: profileData.currentCompany }),
        ...(profileData.yearsOfExperience && { yearsOfExperience: profileData.yearsOfExperience }),
        ...(profileData.jobLocation && { jobLocation: profileData.jobLocation }),
        ...(profileData.preferredRoles?.length > 0 && { preferredRoles: profileData.preferredRoles }),

        // Educational Background - only include if they have values
        ...(profileData.highestQualification && { highestQualification: profileData.highestQualification }),
        ...(profileData.degreeName && { degreeName: profileData.degreeName }),
        ...(profileData.institution && { institution: profileData.institution }),
        ...(profileData.yearOfPassing && { yearOfPassing: profileData.yearOfPassing }),
        ...(profileData.gpa && { gpa: profileData.gpa }),

        // Skills - only include if they have values
        ...(profileData.technicalSkills?.length > 0 && { technicalSkills: profileData.technicalSkills }),
        ...(profileData.softSkills?.length > 0 && { softSkills: profileData.softSkills }),
        ...(profileData.languages?.length > 0 && { languages: profileData.languages }),

        // Projects - only include if they have values
        ...(profileData.projects?.length > 0 && { projects: profileData.projects }),

        // Job Preferences - only include if they have values
        ...(profileData.employmentType?.length > 0 && { employmentType: profileData.employmentType }),
        ...(profileData.preferredLocations?.length > 0 && { preferredLocations: profileData.preferredLocations }),
        ...(profileData.expectedSalaryRange && { expectedSalaryRange: profileData.expectedSalaryRange }),

        // Resume - only include if it has a value
        ...(profileData.resumeUrl && { resumeUrl: profileData.resumeUrl })
      };

      // Save to backend with error handling
      const response = await api.patch('/users/profile', formattedData);

      if (response.data) {
        // Update local state with saved data
        setProfileData(prev => ({
          ...prev,
          ...response.data,
          fullName: user.name // Always keep name from auth
        }));
        setSaveSuccess(true);
        setTimeout(() => {
          setIsEditing(false);
          setSaveSuccess(false);
        }, 1500);
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      // More detailed error message
      let errorMessage = 'Failed to save profile. ';
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        errorMessage += `Server error: ${error.response.status} - ${error.response.data.message || 'Unknown error'}`;
      } else if (error.request) {
        // The request was made but no response was received
        errorMessage += 'No response received from server. Please check your internet connection.';
      } else {
        // Something happened in setting up the request that triggered an Error
        errorMessage += error.message || 'Unknown error occurred';
      }
      alert(errorMessage);
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddSkill = (type) => {
    if (!newSkill.trim()) return;
    
    setProfileData(prev => ({
      ...prev,
      [type]: [...prev[type], newSkill.trim()]
    }));
    setNewSkill('');
  };

  const handleRemoveSkill = (type, skillToRemove) => {
    setProfileData(prev => ({
      ...prev,
      [type]: prev[type].filter(skill => skill !== skillToRemove)
    }));
  };

  const handleAddProject = () => {
    if (!newProject.name || !newProject.description) return;
    
    const projectToAdd = {
      name: newProject.name,
      description: newProject.description,
      technologies: newProject.technologies,
      link: newProject.link || ''
    };
    
    setProfileData(prev => ({
      ...prev,
      projects: [...prev.projects, projectToAdd]
    }));
    setNewProject({
      name: '',
      description: '',
      technologies: [],
      link: ''
    });
  };

  const handleRemoveProject = (index) => {
    setProfileData(prev => ({
      ...prev,
      projects: prev.projects.filter((_, i) => i !== index)
    }));
  };

  const handleResumeUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append('resume', file);
      
      const response = await api.post('/users/profile/resume', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setProfileData(prev => ({
        ...prev,
        resumeUrl: response.data.resumeUrl
      }));
    } catch (error) {
      console.error('Error uploading resume:', error);
    }
  };

  if (!user) return null;
  if (user.role === 'organization') return <OrganizationProfile />;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div className={styles.avatar}>
          {profileData.fullName?.charAt(0).toUpperCase() || 'J'}
        </div>
        <div className={styles.userInfo}>
          <h1>{profileData.fullName}</h1>
          <p>{profileData.currentJobTitle} {profileData.currentCompany ? `at ${profileData.currentCompany}` : ''}</p>
          <div className={styles.socialLinks}>
            {isEditing ? (
              <>
                <div className={styles.formGroup}>
                  <input
                    type="text"
                    placeholder="LinkedIn URL"
                    value={profileData.linkedinUrl}
                    onChange={(e) => setProfileData(prev => ({
                      ...prev,
                      linkedinUrl: e.target.value
                    }))}
                  />
                </div>
                <div className={styles.formGroup}>
                  <input
                    type="text"
                    placeholder="GitHub URL"
                    value={profileData.githubUrl}
                    onChange={(e) => setProfileData(prev => ({
                      ...prev,
                      githubUrl: e.target.value
                    }))}
                  />
                </div>
              </>
            ) : (
              <>
                {profileData.linkedinUrl && (
                  <a href={profileData.linkedinUrl} target="_blank" rel="noopener noreferrer">
                    <Linkedin size={20} />
                  </a>
                )}
                {profileData.githubUrl && (
                  <a href={profileData.githubUrl} target="_blank" rel="noopener noreferrer">
                    <GithubIcon size={20} />
                  </a>
                )}
              </>
            )}
          </div>
          <div className={styles.location}>
            {profileData.jobLocation && <><MapPin size={16} /> {profileData.jobLocation}</>}
          </div>
        </div>
        <button 
          className={`${styles.editButton} ${isSaving ? styles.saving : ''} ${saveSuccess ? styles.success : ''}`}
          onClick={() => isEditing ? handleSave() : setIsEditing(true)}
          disabled={isSaving}
        >
          {isSaving ? (
            'Saving...'
          ) : saveSuccess ? (
            <>
              <Check size={16} />
              Saved!
            </>
          ) : isEditing ? (
            'Save Changes'
          ) : (
            'Edit Profile'
          )}
        </button>
      </div>

      <div className={styles.content}>
        <div className={styles.main}>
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
            <>
              {/* Personal Details Section */}
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>Personal Details</h2>
                  {isEditing && <Edit2 size={16} />}
                </div>
                <div className={styles.sectionContent}>
                  {isEditing ? (
                    <div className={styles.editForm}>
                      <div className={styles.formGroup}>
                        <label>Email Address</label>
                        <input
                          type="email"
                          value={profileData.email}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            email: e.target.value
                          }))}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Mobile Number</label>
                        <input
                          type="tel"
                          value={profileData.mobile}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            mobile: e.target.value
                          }))}
                        />
                      </div>
                      <div className={styles.formRow}>
                        <div className={styles.formGroup}>
                          <label>Date of Birth</label>
                          <input
                            type="date"
                            value={profileData.dateOfBirth}
                            onChange={(e) => setProfileData(prev => ({
                              ...prev,
                              dateOfBirth: e.target.value
                            }))}
                          />
                        </div>
                        <div className={styles.formGroup}>
                          <label>Gender</label>
                          <select
                            value={profileData.gender}
                            onChange={(e) => setProfileData(prev => ({
                              ...prev,
                              gender: e.target.value
                            }))}
                          >
                            <option value="">Select Gender</option>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className={styles.detailsGrid}>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Email:</span>
                        <span>{profileData.email || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Mobile:</span>
                        <span>{profileData.mobile || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Date of Birth:</span>
                        <span>{profileData.dateOfBirth ? new Date(profileData.dateOfBirth).toLocaleDateString() : 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Gender:</span>
                        <span>{profileData.gender || 'Not specified'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Professional Details Section */}
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>Professional Details</h2>
                  <Briefcase size={20} />
                </div>
                <div className={styles.sectionContent}>
                  {isEditing ? (
                    <div className={styles.editForm}>
                      <div className={styles.formGroup}>
                        <label>Current Job Title</label>
                        <input
                          type="text"
                          value={profileData.currentJobTitle}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            currentJobTitle: e.target.value
                          }))}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Current Company</label>
                        <input
                          type="text"
                          value={profileData.currentCompany}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            currentCompany: e.target.value
                          }))}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Years of Experience</label>
                        <input
                          type="number"
                          value={profileData.yearsOfExperience}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            yearsOfExperience: e.target.value
                          }))}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Job Location</label>
                        <input
                          type="text"
                          value={profileData.jobLocation}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            jobLocation: e.target.value
                          }))}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Preferred Job Roles</label>
                        <input
                          type="text"
                          placeholder="Enter roles separated by commas"
                          value={profileData.preferredRoles.join(', ')}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            preferredRoles: e.target.value.split(',').map(role => role.trim())
                          }))}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className={styles.detailsGrid}>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Current Role:</span>
                        <span>{profileData.currentJobTitle || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Company:</span>
                        <span>{profileData.currentCompany || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Experience:</span>
                        <span>{profileData.yearsOfExperience ? `${profileData.yearsOfExperience} years` : 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Location:</span>
                        <span>{profileData.jobLocation || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Preferred Roles:</span>
                        <span>{profileData.preferredRoles.length > 0 ? profileData.preferredRoles.join(', ') : 'Not specified'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Educational Background Section */}
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>Educational Background</h2>
                  <GraduationCap size={20} />
                </div>
                <div className={styles.sectionContent}>
                  {isEditing ? (
                    <div className={styles.editForm}>
                      <div className={styles.formGroup}>
                        <label>Highest Qualification</label>
                        <select
                          value={profileData.highestQualification}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            highestQualification: e.target.value
                          }))}
                        >
                          <option value="">Select Qualification</option>
                          <option value="High School">High School</option>
                          <option value="Bachelor's Degree">Bachelor's Degree</option>
                          <option value="Master's Degree">Master's Degree</option>
                          <option value="Ph.D.">Ph.D.</option>
                          <option value="Diploma">Diploma</option>
                        </select>
                      </div>
                      <div className={styles.formGroup}>
                        <label>Degree Name</label>
                        <input
                          type="text"
                          placeholder="e.g., B.Tech, MBA"
                          value={profileData.degreeName}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            degreeName: e.target.value
                          }))}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Institution Name</label>
                        <input
                          type="text"
                          value={profileData.institution}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            institution: e.target.value
                          }))}
                        />
                      </div>
                      <div className={styles.formRow}>
                        <div className={styles.formGroup}>
                          <label>Year of Passing</label>
                          <input
                            type="number"
                            min="1900"
                            max={new Date().getFullYear()}
                            value={profileData.yearOfPassing}
                            onChange={(e) => setProfileData(prev => ({
                              ...prev,
                              yearOfPassing: e.target.value
                            }))}
                          />
                        </div>
                        <div className={styles.formGroup}>
                          <label>Percentage/CGPA</label>
                          <input
                            type="text"
                            placeholder="e.g., 8.5 or 85%"
                            value={profileData.gpa}
                            onChange={(e) => setProfileData(prev => ({
                              ...prev,
                              gpa: e.target.value
                            }))}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className={styles.detailsGrid}>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Highest Qualification:</span>
                        <span>{profileData.highestQualification || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Degree:</span>
                        <span>{profileData.degreeName || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Institution:</span>
                        <span>{profileData.institution || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Year of Passing:</span>
                        <span>{profileData.yearOfPassing || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Percentage/CGPA:</span>
                        <span>{profileData.gpa || 'Not specified'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </section>

              {/* Skills Section */}
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>Skills & Languages</h2>
                  <Code size={20} />
                </div>
                <div className={styles.skillsContainer}>
                  <div className={styles.skillCategory}>
                    <h3>Technical Skills</h3>
                    {isEditing && (
                      <div className={styles.addSkillForm}>
                        <input
                          type="text"
                          placeholder="Add a technical skill"
                          value={newSkill}
                          onChange={(e) => setNewSkill(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleAddSkill('technicalSkills')}
                        />
                        <button onClick={() => handleAddSkill('technicalSkills')}>Add</button>
                      </div>
                    )}
                    <div className={styles.skillTags}>
                      {profileData.technicalSkills.map((skill, index) => (
                        <span key={index} className={styles.tag}>
                          {skill}
                          {isEditing && (
                            <button
                              className={styles.removeSkill}
                              onClick={() => handleRemoveSkill('technicalSkills', skill)}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className={styles.skillCategory}>
                    <h3>Soft Skills</h3>
                    {isEditing && (
                      <div className={styles.addSkillForm}>
                        <input
                          type="text"
                          placeholder="Add a soft skill"
                          value={newSkill}
                          onChange={(e) => setNewSkill(e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && handleAddSkill('softSkills')}
                        />
                        <button onClick={() => handleAddSkill('softSkills')}>Add</button>
                      </div>
                    )}
                    <div className={styles.skillTags}>
                      {profileData.softSkills.map((skill, index) => (
                        <span key={index} className={styles.tag}>
                          {skill}
                          {isEditing && (
                            <button
                              className={styles.removeSkill}
                              onClick={() => handleRemoveSkill('softSkills', skill)}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className={styles.skillCategory}>
                    <h3>Languages</h3>
                    {isEditing && (
                      <div className={styles.addLanguageForm}>
                        <input
                          type="text"
                          placeholder="Language name"
                          value={newSkill}
                          onChange={(e) => setNewSkill(e.target.value)}
                        />
                        <select
                          value={profileData.proficiency}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            proficiency: e.target.value
                          }))}
                        >
                          <option value="">Select Proficiency</option>
                          <option value="Native">Native</option>
                          <option value="Fluent">Fluent</option>
                          <option value="Intermediate">Intermediate</option>
                          <option value="Basic">Basic</option>
                        </select>
                        <button onClick={() => {
                          if (!newSkill.trim() || !profileData.proficiency) return;
                          setProfileData(prev => ({
                            ...prev,
                            languages: [...prev.languages, {
                              name: newSkill.trim(),
                              proficiency: profileData.proficiency
                            }]
                          }));
                          setNewSkill('');
                          setProfileData(prev => ({ ...prev, proficiency: '' }));
                        }}>Add</button>
                      </div>
                    )}
                    <div className={styles.languageList}>
                      {profileData.languages.map((lang, index) => (
                        <div key={index} className={styles.language}>
                          <span>{lang.name}</span>
                          <span className={styles.proficiency}>({lang.proficiency})</span>
                          {isEditing && (
                            <button
                              className={styles.removeLanguage}
                              onClick={() => {
                                setProfileData(prev => ({
                                  ...prev,
                                  languages: prev.languages.filter((_, i) => i !== index)
                                }));
                              }}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              {/* Projects Section */}
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>Projects</h2>
                  {isEditing && (
                    <button className={styles.addButton} onClick={handleAddProject}>
                      <Plus size={16} />
                    </button>
                  )}
                </div>
                {isEditing && (
                  <div className={styles.addProjectForm}>
                    <div className={styles.formGroup}>
                      <input
                        type="text"
                        placeholder="Project Name"
                        value={newProject.name}
                        onChange={(e) => setNewProject(prev => ({
                          ...prev,
                          name: e.target.value
                        }))}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <textarea
                        placeholder="Project Description"
                        value={newProject.description}
                        onChange={(e) => setNewProject(prev => ({
                          ...prev,
                          description: e.target.value
                        }))}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <input
                        type="text"
                        placeholder="Technologies (comma separated)"
                        value={newProject.technologies.join(', ')}
                        onChange={(e) => setNewProject(prev => ({
                          ...prev,
                          technologies: e.target.value.split(',').map(tech => tech.trim())
                        }))}
                      />
                    </div>
                    <div className={styles.formGroup}>
                      <input
                        type="text"
                        placeholder="Project Link (optional)"
                        value={newProject.link}
                        onChange={(e) => setNewProject(prev => ({
                          ...prev,
                          link: e.target.value
                        }))}
                      />
                    </div>
                    <button className={styles.addProjectButton} onClick={handleAddProject}>
                      Add Project
                    </button>
                  </div>
                )}
                <div className={styles.projectsList}>
                  {profileData.projects.map((project, index) => (
                    <div key={project.id || index} className={styles.projectItem}>
                      <div className={styles.projectHeader}>
                        <h3>{project.name}</h3>
                        {isEditing && (
                          <button
                            className={styles.removeProject}
                            onClick={() => handleRemoveProject(index)}
                          >
                            <X size={16} />
                          </button>
                        )}
                      </div>
                      <p className={styles.projectDescription}>{project.description}</p>
                      <div className={styles.projectTechnologies}>
                        {project.technologies.map((tech, i) => (
                          <span key={i} className={styles.tag}>{tech}</span>
                        ))}
                      </div>
                      {project.link && (
                        <a
                          href={project.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={styles.projectLink}
                        >
                          <GithubIcon size={16} /> View Project
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {/* Resume Section */}
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>Resume/CV</h2>
                  <FileText size={20} />
                </div>
                <div className={styles.resumeUpload}>
                  <input
                    ref={fileInputRef}
                    type="file"
                    id="resume"
                    accept=".pdf,.doc,.docx"
                    onChange={handleResumeUpload}
                    style={{ display: 'none' }}
                  />
                  <button
                    className={styles.uploadButton}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload size={16} />
                    {profileData.resumeUrl ? 'Update Resume' : 'Upload Resume'}
                  </button>
                  {profileData.resumeUrl && (
                    <a
                      href={profileData.resumeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={styles.viewResume}
                    >
                      View Current Resume
                    </a>
                  )}
                </div>
              </section>

              {/* Job Preferences Section */}
              <section className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h2>Job Preferences</h2>
                  <Briefcase size={20} />
                </div>
                <div className={styles.sectionContent}>
                  {isEditing ? (
                    <div className={styles.editForm}>
                      <div className={styles.formGroup}>
                        <label>Employment Type</label>
                        <select
                          multiple
                          value={profileData.employmentType}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            employmentType: Array.from(e.target.selectedOptions, option => option.value)
                          }))}
                        >
                          <option value="Full-time">Full-time</option>
                          <option value="Part-time">Part-time</option>
                          <option value="Contract">Contract</option>
                          <option value="Internship">Internship</option>
                          <option value="Remote">Remote</option>
                        </select>
                      </div>
                      <div className={styles.formGroup}>
                        <label>Preferred Locations</label>
                        <input
                          type="text"
                          placeholder="Enter locations separated by commas"
                          value={profileData.preferredLocations.join(', ')}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            preferredLocations: e.target.value.split(',').map(loc => loc.trim())
                          }))}
                        />
                      </div>
                      <div className={styles.formGroup}>
                        <label>Expected Salary Range</label>
                        <input
                          type="text"
                          value={profileData.expectedSalaryRange}
                          onChange={(e) => setProfileData(prev => ({
                            ...prev,
                            expectedSalaryRange: e.target.value
                          }))}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className={styles.detailsGrid}>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Employment Type:</span>
                        <span>{profileData.employmentType.join(', ') || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Preferred Locations:</span>
                        <span>{profileData.preferredLocations.join(', ') || 'Not specified'}</span>
                      </div>
                      <div className={styles.detailItem}>
                        <span className={styles.label}>Expected Salary Range:</span>
                        <span>{profileData.expectedSalaryRange || 'Not specified'}</span>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            </>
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
    </div>
  );
};

// Post component (copied from Home.jsx, with showActions prop)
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

export default CandidateProfile; 