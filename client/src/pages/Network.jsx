import React, { useState, useEffect, useRef } from 'react';
import styles from '../styles/Profile.module.css';
import { useAuth } from '../context/AuthContext';
import { User as UserIcon, Users, Search, Plus } from 'lucide-react';
import axios from 'axios';
import { API_URL } from '../services/networkService';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' }
});

// Add a request interceptor to include the token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Dummy data for illustration
const dummyUsers = [
  { _id: '1', name: 'Alice', about: 'Frontend Developer', avatar: 'A' },
  { _id: '2', name: 'Bob', about: 'Backend Developer', avatar: 'B' },
  { _id: '3', name: 'Charlie', about: 'Fullstack Dev', avatar: 'C' },
  { _id: '4', name: 'Diana', about: 'UI/UX Designer', avatar: 'D' },
];

const Network = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('followers');
  const [search, setSearch] = useState({ followers: '', following: '', suggestions: '' });
  const [followers, setFollowers] = useState([]); // Users who follow current user
  const [following, setFollowing] = useState([]); // Users current user follows
  const [suggestions, setSuggestions] = useState([]); // All users
  const [pendingFollowIds, setPendingFollowIds] = useState({});
  const [pendingUnfollowIds, setPendingUnfollowIds] = useState({});
  const [pendingRemoveFollowerIds, setPendingRemoveFollowerIds] = useState({});

  // Normalize to a comparable string ID for mixed backends (_id vs id)
  const getId = (entity) => String(entity && (entity._id || entity.id || ''));

  const latestRequestSeq = useRef(0);

  const refreshNetwork = async () => {
    const seq = ++latestRequestSeq.current;
    if (!user) return;
    
    try {
      const [allUsersRes, followersRes, followingRes] = await Promise.all([
        api.get('/users'),
        api.get('/users/followers'),
        api.get('/users/following')
      ]);
      if (seq !== latestRequestSeq.current) return;
      
      const normalize = (u) => ({
        ...u,
        _id: String((u && (u._id || u.id)) || '')
      });
      
      const allUsers = ((allUsersRes.data || []).map(normalize)).filter(u => u._id && u._id !== String(user._id));
      const followersList = (followersRes.data || []).map(normalize).filter(u => u._id);
      const followingList = (followingRes.data || []).map(normalize).filter(u => u._id);
      const followingIds = new Set(followingList.map(u => u._id));
      const suggestionsList = allUsers.filter(u => !followingIds.has(u._id));
      
      setFollowers(followersList);
      setFollowing(followingList);
      setSuggestions(suggestionsList);
    } catch (error) {
      console.error('Error refreshing network data:', error);
    }
  };

  useEffect(() => {
    refreshNetwork();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Filtered lists
  const filteredFollowers = followers.filter(u => (u.displayName || u.name || '').toLowerCase().includes(search.followers.toLowerCase()));
  const filteredFollowing = following.filter(u => (u.displayName || u.name || '').toLowerCase().includes(search.following.toLowerCase()));
  const filteredSuggestions = suggestions.filter(u => (u.displayName || u.name || '').toLowerCase().includes(search.suggestions.toLowerCase()));

  // Follow logic
  const handleFollow = async (userToFollow) => {
    const id = getId(userToFollow);
    if (pendingFollowIds[id]) return;
    
    // Set pending state
    setPendingFollowIds(p => ({ ...p, [id]: true }));
    
    // Normalize the user object consistently
    const normalizedUser = {
      ...userToFollow,
      _id: id // Use the normalized ID
    };
    
    // Optimistic UI updates
    setFollowing(prev => [...prev, normalizedUser]);
    setSuggestions(prev => prev.filter(u => getId(u) !== id));
    
    try {
      await api.post(`/users/follow/${id}`);
      // Success - optimistic update is already applied
    } catch (err) {
      // Rollback on error
      setFollowing(prev => prev.filter(u => getId(u) !== id));
      setSuggestions(prev => prev.find(u => getId(u) === id) ? prev : [...prev, normalizedUser]);
      console.error('Follow error:', err);
    } finally {
      // Clear pending state
      setPendingFollowIds(p => {
        const next = { ...p };
        delete next[id];
        return next;
      });
    }
  };

  const handleUnfollow = async (userToUnfollow) => {
    const id = getId(userToUnfollow);
    if (pendingUnfollowIds[id]) return;
    
    // Set pending state
    setPendingUnfollowIds(p => ({ ...p, [id]: true }));
    
    // Normalize the user object consistently
    const normalizedUser = {
      ...userToUnfollow,
      _id: id // Use the normalized ID
    };
    
    // Optimistic UI updates
    setFollowing(prev => prev.filter(u => getId(u) !== id));
    setSuggestions(prev => prev.find(u => getId(u) === id) ? prev : [...prev, normalizedUser]);
    
    try {
      await api.delete(`/users/follow/${id}`);
      // Success - optimistic update is already applied
    } catch (err) {
      // Rollback on error
      setFollowing(prev => [...prev, normalizedUser]);
      setSuggestions(prev => prev.filter(u => getId(u) !== id));
      console.error('Unfollow error:', err);
    } finally {
      // Clear pending state
      setPendingUnfollowIds(p => {
        const next = { ...p };
        delete next[id];
        return next;
      });
    }
  };

  // Note: Remove action is not used in Following tab; only Unfollow is available.

  const handleRemoveFollower = async (follower) => {
    const id = getId(follower);
    if (pendingRemoveFollowerIds[id]) return;
    
    // Set pending state
    setPendingRemoveFollowerIds(p => ({ ...p, [id]: true }));
    
    // Normalize the user object consistently
    const normalizedUser = {
      ...follower,
      _id: id // Use the normalized ID
    };
    
    // Optimistic UI updates
    setFollowers(prev => prev.filter(u => getId(u) !== id));
    setSuggestions(prev => prev.find(u => getId(u) === id) ? prev : [...prev, normalizedUser]);
    
    try {
      await api.delete(`/users/followers/${id}`);
      // Success - optimistic update is already applied
    } catch (err) {
      // Rollback on error
      setFollowers(prev => [...prev, normalizedUser]);
      setSuggestions(prev => prev.filter(u => getId(u) !== id));
      console.error('Remove follower error:', err);
    } finally {
      // Clear pending state
      setPendingRemoveFollowerIds(p => {
        const next = { ...p };
        delete next[id];
        return next;
      });
    }
  };

  // User card
  const UserCard = ({ user, showFollow, onFollow, actionLabel, onAction, disabled, actionDisabled }) => (
    <div className={styles.userCard} style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem', background: '#f8f9fa', padding: '1rem', borderRadius: '8px' }}>
      <div className={styles.avatar} style={{ width: 48, height: 48, borderRadius: '50%', background: '#0a66c2', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>
        {user.avatar || (user.displayName || user.name || '').charAt(0).toUpperCase()}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 600 }}>{user.displayName || user.name}</div>
        <div style={{ color: '#666' }}>{user.about}</div>
      </div>
      {showFollow && (
        <button type="button" className={styles.editButton} disabled={!!disabled} onClick={() => onFollow(user)}>
          <Plus size={16} style={{ marginRight: 4 }} /> Follow
        </button>
      )}
      {actionLabel && (
        <button type="button" className={styles.editButton} disabled={!!actionDisabled} onClick={() => onAction(user)}>{actionLabel}</button>
      )}
    </div>
  );

  return (
    <div className={styles.container}>
      <div className={styles.tabs}>
        <button className={`${styles.tab} ${activeTab === 'followers' ? styles.active : ''}`} onClick={() => setActiveTab('followers')}>
          Followers
        </button>
        <button className={`${styles.tab} ${activeTab === 'following' ? styles.active : ''}`} onClick={() => setActiveTab('following')}>
          Following
        </button>
        <button className={`${styles.tab} ${activeTab === 'suggestions' ? styles.active : ''}`} onClick={() => setActiveTab('suggestions')}>
          Suggestions
        </button>
      </div>
      <div style={{ padding: '2rem' }}>
        {/* Search bar */}
        <div style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Search size={18} style={{ color: '#888' }} />
          <input
            type="text"
            placeholder={`Search ${activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}`}
            value={search[activeTab]}
            onChange={e => setSearch(s => ({ ...s, [activeTab]: e.target.value }))}
            style={{ flex: 1, padding: '0.5rem', border: '1px solid #e0e0e0', borderRadius: 4 }}
          />
        </div>
        {/* Tab content */}
        {activeTab === 'followers' && (
          <div>
            {filteredFollowers.length === 0 ? <div>No followers found.</div> :
              filteredFollowers.map(u => (
                <UserCard
                  key={`follower-${getId(u)}`}
                  user={u}
                  actionLabel="Remove"
                  onAction={handleRemoveFollower}
                  actionDisabled={pendingRemoveFollowerIds[getId(u)]}
                />
              ))}
          </div>
        )}
        {activeTab === 'following' && (
          <div>
            {filteredFollowing.length === 0 ? <div>Not following anyone yet.</div> :
              filteredFollowing.map(u => (
                <UserCard
                  key={`following-${getId(u)}`}
                  user={u}
                  actionLabel="Unfollow"
                  onAction={handleUnfollow}
                  actionDisabled={pendingUnfollowIds[getId(u)]}
                />
              ))}
          </div>
        )}
        {activeTab === 'suggestions' && (
          <div>
            {filteredSuggestions.length === 0 ? <div>No suggestions found.</div> :
              filteredSuggestions.map(u => (
                <UserCard
                  key={`suggestion-${getId(u)}`}
                  user={u}
                  showFollow
                  onFollow={handleFollow}
                  disabled={pendingFollowIds[getId(u)]}
                />
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Network; 