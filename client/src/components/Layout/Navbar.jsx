import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Home, Briefcase, Users, MessageSquare, User, LogOut } from 'lucide-react';
import styles from '../../styles/Navbar.module.css';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (!user) return null;

  return (
    <nav className={styles.navbar}>
      <div className={styles.logo}>
        <Link to="/">Job Portal</Link>
      </div>
      
      <div className={styles.links}>
        <Link to="/" className={styles.link}>
          <Home size={20} />
          <span>Home</span>
        </Link>
        
        <Link to="/jobs" className={styles.link}>
          <Briefcase size={20} />
          <span>Jobs</span>
        </Link>
        
        <Link to="/network" className={styles.link}>
          <Users size={20} />
          <span>Network</span>
        </Link>
        
        <Link to="/messages" className={styles.link}>
          <MessageSquare size={20} />
          <span>Messages</span>
        </Link>
        
        <Link to="/profile" className={styles.link}>
          <User size={20} />
          <span>Profile</span>
        </Link>
        
        <button onClick={handleLogout} className={styles.logoutButton}>
          <LogOut size={20} />
          <span>Logout</span>
        </button>
      </div>
    </nav>
  );
};

export default Navbar; 