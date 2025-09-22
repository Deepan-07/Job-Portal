import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from '../styles/Auth.module.css';
import { GraduationCap, Briefcase } from 'lucide-react'; // Import icons from lucide-react

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'candidate',
    company: ''
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      let dataToSend;
      if (formData.role === 'organization') {
        dataToSend = {
          password: formData.password,
          role: 'organization',
          organizationDetails: {
            name: formData.company,
            email: formData.email
          }
        };
      } else {
        dataToSend = {
        email: formData.email,
        password: formData.password,
          role: 'candidate',
        name: formData.name
      };
      }

      const result = await register(dataToSend);
      if (result.success) {
        navigate('/'); // Navigate to home page on successful registration
      } else {
        setError(result.message || 'Registration failed'); // Display error message
      }
    } catch (error) {
      setError('Registration failed. Please try again.'); // Generic error for network issues
      console.error('Registration error:', error);
    }
  };

  const handleRoleSelect = (role) => {
    setFormData({ ...formData, role });
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.authBox}>
        <h1 className={styles.logo}>Job Portal</h1> {/* Logo changed to Bolt */}
        <h2 className={styles.title}>Create your account</h2>
        <p className={styles.subtitle}>Join our platform to connect with opportunities</p>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.roleSelector}>
          <div
            className={`${styles.roleOption} ${formData.role === 'candidate' ? styles.active : ''}`}
            onClick={() => handleRoleSelect('candidate')}
          >
            <div className={styles.roleIcon}>
              <GraduationCap size={48} />
            </div>
            <span>Candidate</span>
          </div>
          <div
            className={`${styles.roleOption} ${formData.role === 'organization' ? styles.active : ''}`}
            onClick={() => handleRoleSelect('organization')}
          >
            <div className={styles.roleIcon}>
              <Briefcase size={48} />
            </div>
            <span>Organization</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {formData.role === 'candidate' && (
            <div className={styles.inputGroup}>
              <input
                type="text"
                name="name"
                placeholder="Full Name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>
          )}
          {formData.role === 'organization' && (
            <div className={styles.inputGroup}>
              <input
                type="text"
                name="company"
                placeholder="Organization Name"
                value={formData.company}
                onChange={handleChange}
                required
              />
            </div>
          )}
          <div className={styles.inputGroup}>
            <input
              type="email"
              name="email"
              placeholder="Email address"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className={styles.inputGroup}>
            <input
              type="password"
              name="password"
              placeholder="Password"
              value={formData.password}
              onChange={handleChange}
              required
              minLength="3" // Minimum password length
            />
          </div>

          <button type="submit" className={styles.submitButton}>
            Create Account
          </button>
        </form>

        <p className={styles.switchAuth}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;
