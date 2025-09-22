import React, { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import styles from '../styles/Auth.module.css';
import { GraduationCap, Briefcase } from 'lucide-react'; // Import icons from lucide-react

const Login = () => {
  const navigate = useNavigate();
  const { login, user } = useAuth();
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'candidate' // Default role is candidate
  });
  const [rememberMe, setRememberMe] = useState(false);

  if (user) return <Navigate to='/' replace />;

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
      const result = await login(formData.email, formData.password, formData.role);
      if (result.success) {
        navigate('/'); // Navigate to home page after successful login
      } else {
        setError(result.message || 'Invalid email or password');
      }
    } catch (error) {
      setError('Login failed. Please try again.');
      console.error('Login error:', error);
    }
  };

  const handleRoleSelect = (role) => {
    setFormData({ ...formData, role });
  };

  return (
    <div className={styles.authContainer}>
      <div className={styles.authBox}>
        <h1 className={styles.logo}>Job Portal</h1> {/* Changed logo to Bolt */}
        <h2 className={styles.title}>Sign in to your account</h2>
        <p className={styles.subtitle}>Connect with companies and find your dream Jobs/internship</p>

        {error && <div className={styles.error}>{error}</div>}

        <div className={styles.roleSelector}>
          <div
            className={`${styles.roleOption} ${formData.role === 'candidate' ? styles.active : ''}`}
            onClick={() => handleRoleSelect('candidate')}
          >
            <div className={styles.roleIcon}>
              {/* Replaced emoji with GraduationCap icon */}
              <GraduationCap size={48} />
            </div>
            <span>Candidate</span>
          </div>
          <div
            className={`${styles.roleOption} ${formData.role === 'organization' ? styles.active : ''}`}
            onClick={() => handleRoleSelect('organization')}
          >
            <div className={styles.roleIcon}>
              {/* Replaced emoji with Briefcase icon */}
              <Briefcase size={48} />
            </div>
            <span>Organization</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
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
            />
          </div>

          <div className={styles.options}>
            <label className={styles.rememberMe}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
              />
              Remember me
            </label>
            <Link to="/forgot-password" className={styles.forgotPassword}>
              Forgot your password?
            </Link>
          </div>

          <button type="submit" className={styles.submitButton}>
            Sign in
          </button>
        </form>

        <p className={styles.switchAuth}>
          Don't have an account? <Link to="/register">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
