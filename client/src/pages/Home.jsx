import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Image } from 'lucide-react';
import styles from '../styles/Home.module.css';

const Home = () => {
  const { user } = useAuth();
  const [postText, setPostText] = useState('');
  const [image, setImage] = useState(null);
  const [posts, setPosts] = useState([]);
  const [commentText, setCommentText] = useState({});
  const [openCommentBox, setOpenCommentBox] = useState(null);

  // Fetch posts
  const fetchPosts = async () => {
    const res = await axios.get('/api/posts', {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    setPosts(res.data);
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  const handlePost = async (e) => {
    e.preventDefault();
    if (!postText && !image) return;
    const formData = new FormData();
    formData.append('text', postText);
    if (image) formData.append('image', image);
    await axios.post('/api/posts', formData, {
      headers: {
        Authorization: `Bearer ${localStorage.getItem('token')}`,
        'Content-Type': 'multipart/form-data'
      }
    });
    setPostText('');
    setImage(null);
    fetchPosts();
  };

  const handleLike = async (postId) => {
    await axios.post(`/api/posts/${postId}/like`, {}, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    fetchPosts();
  };

  const handleComment = async (postId) => {
    if (!commentText[postId]) return;
    await axios.post(`/api/posts/${postId}/comment`, { text: commentText[postId] }, {
      headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
    });
    setCommentText((prev) => ({ ...prev, [postId]: '' }));
    fetchPosts();
  };

  return (
    <div className={styles.container}>
      {/* Create Post Section */}
      <div className={styles.createPost}>
        <div className={styles.userAvatar}>
          {(user?.name || user?.organizationDetails?.name || 'U').charAt(0).toUpperCase()}
        </div>
        <form onSubmit={handlePost} className={styles.postForm}>
          <textarea
            value={postText}
            onChange={(e) => setPostText(e.target.value)}
            placeholder="Share your thoughts..."
            className={styles.postInput}
          />
          <div className={styles.postActions}>
            <label className={styles.imageButton}>
              <Image size={20} />
              <input type="file" accept="image/*" style={{ display: 'none' }} onChange={e => setImage(e.target.files[0])} />
            </label>
            <button 
              type="submit" 
              className={styles.postButton}
              disabled={!postText.trim() && !image}
            >
              Post
            </button>
          </div>
        </form>
      </div>

      {/* Feed Posts */}
      <div className={styles.feed}>
        {posts.map(post => (
          <Post
            key={post._id}
            post={post}
            onLike={() => handleLike(post._id)}
            onComment={() => handleComment(post._id)}
            commentValue={commentText[post._id] || ''}
            setCommentValue={val => setCommentText(prev => ({ ...prev, [post._id]: val }))}
            openCommentBox={openCommentBox}
            setOpenCommentBox={setOpenCommentBox}
          />
        ))}
      </div>
    </div>
  );
};

const Post = ({ post, onLike, onComment, commentValue, setCommentValue, openCommentBox, setOpenCommentBox }) => {
  const { user } = useAuth();
  const [isFollowing, setIsFollowing] = useState(false);
  const [loading, setLoading] = useState(false);
  const postUser = post.user;
  const avatar = postUser?.avatar || postUser?.name?.charAt(0) || postUser?.organizationDetails?.name?.charAt(0) || 'U';
  const name = postUser?.name || postUser?.organizationDetails?.name || 'User';

  useEffect(() => {
    if (!user || !postUser || user._id === postUser._id) {
      setIsFollowing(false);
      return;
    }
    // Check if current user is following the post author
    setIsFollowing(
      user.following && user.following.some(f => f._id === postUser._id)
    );
  }, [user, postUser]);

  const handleFollow = async () => {
    if (!user || !postUser) return;
    setLoading(true);
    try {
      await axios.post(`/api/users/follow/${postUser._id}`, {}, {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
      });
      setIsFollowing(true);
    } catch (err) {
      // Optionally show error
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.post}>
      <div className={styles.postHeader}>
        <div className={styles.userAvatar}>{avatar}</div>
        <div className={styles.postInfo}>
          <h4>{name}</h4>
        </div>
        {user && postUser && user._id !== postUser._id && (
          isFollowing ? (
            <button className={styles.actionButton} disabled>Following</button>
          ) : (
            <button className={styles.actionButton} onClick={handleFollow} disabled={loading}>Follow</button>
          )
        )}
      </div>
      <div className={styles.postContent}>
        <p>{post.text}</p>
        {post.imageUrl && <img src={post.imageUrl} alt="post" className={styles.postImage} />}
      </div>
      <div className={styles.postStats}>
        <span>{post.likes.length} likes</span>
        <span>•</span>
        <span>{post.comments.length} comments</span>
      </div>
      <div className={styles.postActions}>
        <button className={styles.actionButton} onClick={onLike}>Like</button>
        <button
          className={styles.actionButton}
          onClick={() => setOpenCommentBox(openCommentBox === post._id ? null : post._id)}
        >
          Comment
        </button>
      </div>
      {openCommentBox === post._id && (
        <div className={styles.commentSection}>
          <button
            className={styles.closeCommentButton}
            onClick={() => setOpenCommentBox(null)}
            style={{ float: 'right', background: 'none', border: 'none', fontSize: 18, cursor: 'pointer' }}
            aria-label="Close comments"
          >
            ×
          </button>
          <div className={styles.commentsList}>
            {post.comments.map((comment, idx) => {
              const commenter = comment.user;
              if (!commenter) return null; // Skip rendering if commenter is null
              const commenterAvatar = commenter.avatar || commenter.name?.charAt(0) || commenter.organizationDetails?.name?.charAt(0) || 'U';
              const commenterName = commenter.name || commenter.organizationDetails?.name || 'User';

              return (
                <div key={idx} className={styles.commentItem}>
                  <div className={styles.commenterAvatar}>{commenterAvatar}</div>
                  <div className={styles.commentContent}>
                    <b>{commenterName}</b>
                    <p>{comment.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <input
            type="text"
            placeholder="Write a comment..."
            value={commentValue}
            onChange={e => setCommentValue(e.target.value)}
            className={styles.commentInput}
          />
          <button className={styles.commentButton} onClick={onComment}>Post</button>
        </div>
      )}
    </div>
  );
};

export default Home; 