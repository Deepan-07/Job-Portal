import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Search, MapPin, Clock, Plus } from 'lucide-react';
import styles from '../styles/Jobs.module.css';
import OrganizationJobs from './OrganizationJobs';
import { jobService } from '../services/networkService';
import { API_URL } from '../services/networkService';

const CandidateJobs = () => {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({
    jobType: [],
    duration: [],
    industry: []
  });

  if (!user) return null;
  if (user.role === 'candidate') {
    return (
      <StudentJobs />
    );
  } else if (user.role === 'organization') {
    return <OrganizationJobs />;
  }
  return null;
};

const StudentJobs = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState('listed');
  const [jobs, setJobs] = useState([]);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [jobDetails, setJobDetails] = useState(null);
  const [loading, setLoading] = useState(false);
  const [statusMap, setStatusMap] = useState({});
  const [searchTerm, setSearchTerm] = useState('');
  const [filters, setFilters] = useState({ jobType: [], duration: [], industry: [] });
  const [appliedJobDetails, setAppliedJobDetails] = useState(null);
  const [appliedJobStatus, setAppliedJobStatus] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [existingResumeUrl, setExistingResumeUrl] = useState(null);
  const [editResumeMode, setEditResumeMode] = useState(false);
  const [appliedFilters, setAppliedFilters] = useState({ status: [], jobType: [] });

  useEffect(() => {
    if (user) {
      fetchJobs();
    }
  }, [user]);

  useEffect(() => {
    if (user && tab === 'applied') {
      fetchAppliedJobs();
    }
  }, [user, tab]);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const data = await jobService.getAllJobs();
      setJobs(data);
    } finally {
      setLoading(false);
    }
  };
  const fetchAppliedJobs = async () => {
    if (!user) return;
    console.log('Fetching applied jobs...');
    try {
      const data = await jobService.getAppliedJobs();
      setAppliedJobs(data);
      // Build status map for quick lookup
      const map = {};
      data.forEach(job => {
        const applicant = job.applicants.find(a => a.candidate === user._id || (a.candidate && a.candidate._id === user._id));
        map[job._id] = applicant ? applicant.status : 'applied';
      });
      setStatusMap(map);
    } catch (err) {
      setAppliedJobs([]);
      setStatusMap({});
      // Optionally log error: console.error('Failed to fetch applied jobs', err);
    }
  };

  const handleViewJob = async (jobId) => {
    setLoading(true);
    try {
      const data = await jobService.getJob(jobId);
      setJobDetails(data);
      setSelectedJob(jobId);
      // Check if already applied and get resumeUrl
      if (tab === 'listed' && user && data.applicants) {
        const applicant = data.applicants.find(a => a.candidate === user._id || (a.candidate && a.candidate._id === user._id));
        setExistingResumeUrl(applicant && applicant.resumeUrl ? applicant.resumeUrl : null);
        setEditResumeMode(false);
      } else {
        setExistingResumeUrl(null);
        setEditResumeMode(false);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSaveResume = async () => {
    if (!resumeFile) return;
    try {
      await jobService.applyJob(jobDetails._id, resumeFile);
      // Update the UI to show the new resume
      setExistingResumeUrl(null); // force refetch
      // Refetch job details to get the new resumeUrl
      const data = await jobService.getJob(jobDetails._id);
      if (data.applicants) {
        const applicant = data.applicants.find(a => a.candidate === user._id || (a.candidate && a.candidate._id === user._id));
        setExistingResumeUrl(applicant && applicant.resumeUrl ? applicant.resumeUrl : null);
      }
      setResumeFile(null);
      setEditResumeMode(false);
    } catch (err) {
      alert('Failed to update resume.');
    }
  };

  const handleApplyJob = async (jobId) => {
    try {
      await jobService.applyJob(jobId, resumeFile);
    } catch (err) {
      if (err.response && err.response.status === 400 && err.response.data && err.response.data.message === 'Already applied') {
        alert('You have already applied for this job.');
      } else {
        alert('Failed to apply for job.');
      }
    }
    fetchJobs();
    fetchAppliedJobs();
    setSelectedJob(null);
    setJobDetails(null);
    setResumeFile(null);
    setExistingResumeUrl(null);
    setEditResumeMode(false);
  };

  // Filter logic
  const filteredJobs = jobs.filter(job => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (job.organization && (job.organization.name || job.organization.organizationDetails?.name || '').toLowerCase().includes(searchTerm.toLowerCase())) ||
      (job.skills || []).some(skill => skill.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesType = !filters.jobType.length || filters.jobType.includes(job.type);
    const matchesDuration = !filters.duration.length || filters.duration.includes(job.duration);
    const matchesIndustry = !filters.industry.length || (job.organization?.organizationDetails?.industry && filters.industry.includes(job.organization.organizationDetails.industry));
    return matchesSearch && matchesType && matchesDuration && matchesIndustry;
  });

  // Applied tab filtering
  const appliedFilteredJobs = appliedJobs.filter(job => {
    const matchesSearch =
      job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ((job.organization?.name || job.organization?.organizationDetails?.name || '').toLowerCase().includes(searchTerm.toLowerCase()));

    const applicant = job.applicants && user ? job.applicants.find(a => a.candidate === user._id || (a.candidate && a.candidate._id === user._id)) : null;
    const applicantStatus = applicant ? applicant.status : 'applied'; // 'applied' = Not Viewed
    const matchesStatus = !appliedFilters.status.length || appliedFilters.status.includes(applicantStatus);

    const matchesType = !appliedFilters.jobType.length || appliedFilters.jobType.includes(job.type);

    return matchesSearch && matchesStatus && matchesType;
  });

  // Helper to get absolute resume URL
  const getResumeUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `${API_URL.replace('/api','')}${url}`;
  };

  return (
    <div>
      {/* Centered heading and subtitle */}
      <div style={{ margin: '32px 0 0 0', padding: '0 0 24px 0', textAlign: 'center' }}>
        <h1 style={{ fontSize: 32, fontWeight: 700, marginBottom: 4 }}>Find Jobs/Internships</h1>
        <div style={{ color: '#6b7280', fontSize: 18 }}>Discover amazing jobs/internship opportunities from top companies</div>
      </div>
      {/* Tabs navbar */}
      <div className={styles.tabsWrapper}>
        <div className={styles.tabsBar}>
          <button
            className={`${styles.tabItem} ${tab === 'listed' ? styles.active : ''}`}
            onClick={() => { setTab('listed'); setSelectedJob(null); }}
            aria-current={tab === 'listed' ? 'page' : undefined}
          >
            Listed Jobs
            <span className={styles.tabCount}>{filteredJobs.length}</span>
          </button>
          <button
            className={`${styles.tabItem} ${tab === 'applied' ? styles.active : ''}`}
            onClick={() => { setTab('applied'); setSelectedJob(null); }}
            aria-current={tab === 'applied' ? 'page' : undefined}
          >
            Applied Jobs
            <span className={styles.tabCount}>{appliedJobs.length}</span>
          </button>
          <div className={`${styles.tabUnderline} ${tab === 'applied' ? styles.shifted : ''}`} />
        </div>
      </div>
      {/* Content area: filters and job list for Listed Jobs */}
      {tab === 'listed' && !selectedJob && (
        <div className={styles.jobArea}>
          {/* Filters */}
          <div className={`${styles.filters} ${styles.filtersSticky}`} style={{ minWidth: 280 }}>
            <div style={{ fontWeight: 600, fontSize: 20, marginBottom: 18 }}>Filters</div>
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontWeight: 500, marginBottom: 6 }}>Search Jobs</div>
              <div className={styles.searchBar}>
                <Search size={20} />
                <input
                  type="text"
                  placeholder="Job title, company, or key"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontWeight: 500, marginBottom: 6 }}>Job Type</div>
              {['Full Time', 'Part Time', 'Internship', 'Contract'].map(type => (
                <div key={type} style={{ marginBottom: 4 }}>
                  <input type="checkbox" checked={filters.jobType.includes(type.toLowerCase().replace(' ', '-'))} onChange={e => {
                    const val = type.toLowerCase().replace(' ', '-');
                    setFilters(f => ({ ...f, jobType: e.target.checked ? [...f.jobType, val] : f.jobType.filter(t => t !== val) }));
                  }} id={`type-${type}`} />
                  <label htmlFor={`type-${type}`} style={{ marginLeft: 8 }}>{type}</label>
                </div>
              ))}
            </div>
            {/* Duration and Industry filters removed as requested */}
          </div>
          {/* Job List */}
          <div className={styles.jobScroll}>
            <div style={{ fontWeight: 600, fontSize: 24, marginBottom: 18 }}>Showing {filteredJobs.length} internships</div>
            {filteredJobs.map(job => (
              <div key={job._id} className={styles.jobCard} style={{ marginBottom: 32 }}>
                <div className={styles.jobIcon}>
                  {(job.organization?.name || job.organization?.organizationDetails?.name || 'O')[0]}
                </div>
                <div className={styles.jobContent}>
                  <h3>{job.title}</h3>
                  <h4>{job.organization?.name || job.organization?.organizationDetails?.name || 'Organization'}</h4>
                  <div className={styles.jobMeta}>
                    <span><MapPin size={16} /> {job.location}</span>
                    <span>
                      {job.type && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Clock size={16} /> {job.type.replace('-', ' ')}
                      </span>}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ fontWeight: 700 }}>₹</span> {job.salary}
                    </span>
                  </div>
                  <p className={styles.jobDescription}>{job.description}</p>
                  <div className={styles.tags}>
                    {(job.skills || []).map(tag => (
                      <span key={tag} className={styles.tag}>{tag}</span>
                    ))}
                  </div>
                  <div className={styles.jobFooter}>
                    <span className={styles.date}>Posted: {new Date(job.createdAt).toLocaleDateString()}</span>
                    <button className={styles.applyButton} onClick={() => handleViewJob(job._id)}>View Job</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      {tab === 'listed' && selectedJob && jobDetails && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0,0,0,0.15)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 16,
            boxShadow: '0 4px 32px #0002',
            padding: 40,
            minWidth: 420,
            maxWidth: 600,
            width: '100%',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            {/* Close button */}
            <button
              onClick={() => { setSelectedJob(null); setJobDetails(null); setResumeFile(null); setExistingResumeUrl(null); }}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                background: '#f8f9fa',
                border: '1px solid #e5e7eb',
                color: '#dc2626',
                fontWeight: 700,
                fontSize: 24,
                cursor: 'pointer',
                zIndex: 10,
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                transition: 'all 0.2s',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#dc2626';
                e.target.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = '#f8f9fa';
                e.target.style.color = '#dc2626';
              }}
              aria-label="Close"
            >
              ×
            </button>
            {/* Title and Organization */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 20, marginBottom: 18 }}>
              <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 4 }}>{jobDetails.title}</h2>
              <h4 style={{ fontSize: 20, color: '#2563eb', marginBottom: 0 }}>{jobDetails.organization?.name || jobDetails.organization?.organizationDetails?.name || 'Organization'}</h4>
            </div>
            {/* Location and Duration/Salary */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18, color: '#888', fontSize: 16, display: 'flex', gap: 24 }}>
              <span><MapPin size={16} style={{ marginRight: 4 }} /> {jobDetails.location}</span>
              <span><Clock size={16} style={{ marginRight: 4 }} /> {jobDetails.duration || jobDetails.salary}</span>
            </div>
            {/* Description */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18, color: '#444', fontSize: 16 }}>
              {jobDetails.description}
            </div>
            {/* Responsibilities */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18 }}>
              <b>Responsibilities:</b>
              <ul style={{ margin: '8px 0 0 16px', color: '#444', fontSize: 15 }}>
                {(jobDetails.responsibilities || []).map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
            {/* Requirements */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18 }}>
              <b>Requirements:</b>
              <ul style={{ margin: '8px 0 0 16px', color: '#444', fontSize: 15 }}>
                {(jobDetails.requirements || []).map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
            {/* Skills */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18 }}>
              <b>Skills:</b>
              <ul style={{ margin: '8px 0 0 16px', color: '#444', fontSize: 15 }}>
                {(jobDetails.skills || []).map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            {/* Resume Upload */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18 }}>
              <b>Attach Resume (PDF):</b>
              {existingResumeUrl && !editResumeMode && (
                <div style={{ margin: '8px 0', display: 'flex', alignItems: 'center', gap: 16 }}>
                  <a href={getResumeUrl(existingResumeUrl)} target="_blank" rel="noopener noreferrer" style={{ color: '#2563eb', textDecoration: 'underline', fontWeight: 500 }}>
                    View Resume
                  </a>
                  <button onClick={() => setEditResumeMode(true)} style={{ background: '#f3f4f6', color: '#2563eb', border: '1px solid #2563eb', borderRadius: 6, padding: '4px 16px', fontWeight: 500, fontSize: 14, cursor: 'pointer' }}>Edit</button>
                </div>
              )}
              {(!existingResumeUrl || editResumeMode) && (
                <>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={e => setResumeFile(e.target.files[0])}
                    style={{ marginTop: 8 }}
                  />
                  {resumeFile && <div style={{ color: '#2563eb', marginTop: 4 }}>{resumeFile.name}</div>}
                  {editResumeMode && (
                    <button onClick={handleSaveResume} style={{ marginTop: 8, background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 24px', fontWeight: 500, fontSize: 16 }}>Save</button>
                  )}
                </>
              )}
            </div>
            {/* Apply Job button at bottom right */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 24 }}>
              <button
                className={styles.applyButton}
                style={{ fontSize: 18, padding: '12px 32px', borderRadius: 8 }}
                onClick={() => handleApplyJob(jobDetails._id)}
              >
                Apply Job
              </button>
            </div>
          </div>
        </div>
      )}
      {tab === 'applied' && (
        <div className={styles.jobArea}>
          {/* Filters on Applied */}
          <div className={`${styles.filters} ${styles.filtersSticky}`} style={{ minWidth: 280 }}>
            <div style={{ fontWeight: 600, fontSize: 20, marginBottom: 18 }}>Filters</div>
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontWeight: 500, marginBottom: 6 }}>Search Jobs</div>
              <div className={styles.searchBar}>
                <Search size={20} />
                <input
                  type="text"
                  placeholder="Job title, organization, or key"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontWeight: 500, marginBottom: 6 }}>Job Type</div>
              {['full-time', 'part-time', 'internship', 'contract'].map(type => (
                <div key={type} style={{ marginBottom: 4 }}>
                  <input
                    type="checkbox"
                    checked={appliedFilters.jobType.includes(type)}
                    onChange={e => {
                      setAppliedFilters(f => ({
                        ...f,
                        jobType: e.target.checked ? [...f.jobType, type] : f.jobType.filter(t => t !== type)
                      }));
                    }}
                    id={`applied-type-${type}`}
                  />
                  <label htmlFor={`applied-type-${type}`} style={{ marginLeft: 8 }}>{type.replace('-', ' ').replace(/\b\w/g, c => c.toUpperCase())}</label>
                </div>
              ))}
            </div>
            <div style={{ marginBottom: 18 }}>
              <div style={{ fontWeight: 500, marginBottom: 6 }}>Status</div>
              {['applied', 'viewed', 'rejected'].map(s => (
                <div key={s} style={{ marginBottom: 4 }}>
                  <input
                    type="checkbox"
                    checked={appliedFilters.status.includes(s)}
                    onChange={e => {
                      setAppliedFilters(f => ({
                        ...f,
                        status: e.target.checked ? [...f.status, s] : f.status.filter(x => x !== s)
                      }));
                    }}
                    id={`status-${s}`}
                  />
                  <label htmlFor={`status-${s}`} style={{ marginLeft: 8 }}>{s === 'applied' ? 'Not Viewed' : s[0].toUpperCase()+s.slice(1)}</label>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.jobScroll}>
            <div className={styles.jobList}>
              {appliedFilteredJobs.length === 0 ? (
                <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 200, fontSize: 20, color: '#888', width: '100%' }}>
                  No applied jobs yet.
                </div>
              ) : appliedFilteredJobs.map(job => {
                const applicant = job.applicants.find(a => a.candidate === user._id || (a.candidate && a.candidate._id === user._id));
                let status = 'Not Viewed';
                if (applicant) {
                  if (applicant.status === 'viewed') status = 'Application Viewed';
                  else if (applicant.status === 'rejected') status = 'Rejected';
                }
                return (
                  <div key={job._id} className={styles.jobCard} style={{ marginBottom: 32, position: 'relative', minHeight: 180, display: 'flex', flexDirection: 'column' }}>
                    <div className={styles.jobIcon}>
                      {(job.organization?.name || job.organization?.organizationDetails?.name || 'O')[0]}
                    </div>
                    <div className={styles.jobContent}>
                      <h3>{job.title}</h3>
                      <h4>{job.organization?.name || job.organization?.organizationDetails?.name || 'Organization'}</h4>
                      <div className={styles.jobMeta}>
                        <span><MapPin size={16} /> {job.location}</span>
                        <span><Clock size={16} /> {job.duration || job.salary}</span>
                      </div>
                      <p className={styles.jobDescription}>{job.description}</p>
                      <div className={styles.tags}>
                        {(job.skills || []).map(tag => (
                          <span key={tag} className={styles.tag}>{tag}</span>
                        ))}
                      </div>
                      <span className={styles.date}>Posted: {new Date(job.createdAt).toLocaleDateString()}</span>
                    </div>
                    {/* Bottom right status and button */}
                    <div style={{ position: 'absolute', bottom: 24, right: 24, display: 'flex', alignItems: 'center', gap: 16 }}>
                      <button
                        className={styles.applyButton}
                        style={{ background: '#f3f4f6', color: '#2563eb', cursor: 'pointer' }}
                        onClick={() => { setAppliedJobDetails(job); setAppliedJobStatus(status); }}
                      >
                        View Status
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* Modal for viewing applied job details and status */}
      {appliedJobDetails && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100vw',
          height: '100vh',
          background: 'rgba(0,0,0,0.15)',
          zIndex: 1000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: 16,
            boxShadow: '0 4px 32px #0002',
            padding: 40,
            minWidth: 420,
            maxWidth: 600,
            width: '100%',
            position: 'relative',
            display: 'flex',
            flexDirection: 'column',
            maxHeight: '90vh',
            overflowY: 'auto',
          }}>
            {/* Close button */}
            <button
              onClick={() => setAppliedJobDetails(null)}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                background: '#f8f9fa',
                border: '1px solid #e5e7eb',
                color: '#dc2626',
                fontWeight: 700,
                fontSize: 24,
                cursor: 'pointer',
                zIndex: 10,
                width: '32px',
                height: '32px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: '50%',
                transition: 'all 0.2s',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
              }}
              onMouseEnter={(e) => {
                e.target.style.backgroundColor = '#dc2626';
                e.target.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.target.style.backgroundColor = '#f8f9fa';
                e.target.style.color = '#dc2626';
              }}
              aria-label="Close"
            >
              ×
            </button>
            {/* Title and Organization */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 20, marginBottom: 18 }}>
              <h2 style={{ fontSize: 28, fontWeight: 700, marginBottom: 4 }}>{appliedJobDetails.title}</h2>
              <h4 style={{ fontSize: 20, color: '#2563eb', marginBottom: 0 }}>{appliedJobDetails.organization?.name || appliedJobDetails.organization?.organizationDetails?.name || 'Organization'}</h4>
            </div>
            {/* Location and Duration/Salary */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18, color: '#888', fontSize: 16, display: 'flex', gap: 24 }}>
              <span><MapPin size={16} style={{ marginRight: 4 }} /> {appliedJobDetails.location}</span>
              <span><Clock size={16} style={{ marginRight: 4 }} /> {appliedJobDetails.duration || appliedJobDetails.salary}</span>
            </div>
            {/* Description */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18, color: '#444', fontSize: 16 }}>
              {appliedJobDetails.description}
            </div>
            {/* Responsibilities */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18 }}>
              <b>Responsibilities:</b>
              <ul style={{ margin: '8px 0 0 16px', color: '#444', fontSize: 15 }}>
                {(appliedJobDetails.responsibilities || []).map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
            {/* Requirements */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18 }}>
              <b>Requirements:</b>
              <ul style={{ margin: '8px 0 0 16px', color: '#444', fontSize: 15 }}>
                {(appliedJobDetails.requirements || []).map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
            {/* Skills */}
            <div style={{ background: '#f3f4f6', borderRadius: 10, padding: 16, marginBottom: 18 }}>
              <b>Skills:</b>
              <ul style={{ margin: '8px 0 0 16px', color: '#444', fontSize: 15 }}>
                {(appliedJobDetails.skills || []).map((s, i) => <li key={i}>{s}</li>)}
              </ul>
            </div>
            {/* Application Status at bottom */}
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', marginTop: 24 }}>
              <span style={{
                fontSize: 18,
                fontWeight: 600,
                color: appliedJobStatus === 'Rejected' ? '#e11d48' : appliedJobStatus === 'Application Viewed' ? '#2563eb' : '#888',
                background: '#f3f4f6',
                borderRadius: 8,
                padding: '10px 32px',
              }}>{appliedJobStatus}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const EmployerView = () => {
  return (
    <div className={styles.employerView}>
      <div className={styles.actionHeader}>
        <button className={styles.postButton}>
          <Plus size={20} />
          Post New Internship
        </button>
        <div className={styles.searchBar}>
          <Search size={20} />
          <input
            type="text"
            placeholder="Search by title, description or skills"
          />
          <button className={styles.filterButton}>Filters</button>
        </div>
      </div>

      <div className={styles.listings}>
        <JobListingCard
          title="Frontend Developer Intern"
          location="San Francisco, CA"
          duration="3-6 months"
          tags={['React', 'TypeScript', 'CSS', 'HTML', 'JavaScript', 'Git']}
          postedDate="Posted: May 26, 2025"
          applicants={12}
        />

        <JobListingCard
          title="Backend Developer Intern"
          location="San Francisco, CA"
          duration="3 months"
          tags={['Node.js', 'Express', 'MongoDB', 'REST API', 'JavaScript']}
          postedDate="Posted: May 25, 2025"
          applicants={8}
        />

        <JobListingCard
          title="UI/UX Design Intern"
          location="Remote"
          duration="6 months"
          tags={['Figma', 'Adobe XD', 'User Research', 'Prototyping']}
          postedDate="Posted: May 24, 2025"
          applicants={15}
        />
      </div>
    </div>
  );
};

const FilterSection = ({ title, options, selected, onChange }) => {
  return (
    <div className={styles.filterSection}>
      <h3>{title}</h3>
      <div className={styles.options}>
        {options.map(option => (
          <label key={option} className={styles.checkbox}>
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={(e) => {
                if (e.target.checked) {
                  onChange([...selected, option]);
                } else {
                  onChange(selected.filter(item => item !== option));
                }
              }}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </div>
  );
};

const JobCard = ({ title, company, location, duration, description, tags, postedDate }) => {
  return (
    <div className={styles.jobCard}>
      <div className={styles.jobIcon}>
        {company.charAt(0)}
      </div>
      <div className={styles.jobContent}>
        <h3>{title}</h3>
        <h4>{company}</h4>
        
        <div className={styles.jobMeta}>
          <span><MapPin size={16} /> {location}</span>
          <span><Clock size={16} /> {duration}</span>
        </div>

        <p className={styles.jobDescription}>{description}</p>

        <div className={styles.tags}>
          {tags.map(tag => (
            <span key={tag} className={styles.tag}>{tag}</span>
          ))}
        </div>

        <div className={styles.jobFooter}>
          <span className={styles.date}>{postedDate}</span>
          <button className={styles.applyButton}>Apply Now</button>
        </div>
      </div>
    </div>
  );
};

const JobListingCard = ({ title, location, duration, tags, postedDate, applicants }) => {
  return (
    <div className={styles.listingCard}>
      <div className={styles.listingHeader}>
        <div>
          <h3>{title}</h3>
          <div className={styles.listingMeta}>
            <span><MapPin size={16} /> {location}</span>
            <span><Clock size={16} /> {duration}</span>
          </div>
        </div>
        <div className={styles.listingActions}>
          <button className={styles.editButton}>Edit</button>
          <button className={styles.deleteButton}>Delete</button>
        </div>
      </div>

      <div className={styles.tags}>
        {tags.map(tag => (
          <span key={tag} className={styles.tag}>{tag}</span>
        ))}
      </div>

      <div className={styles.listingFooter}>
        <span>{postedDate}</span>
        <span>{applicants} Applicants</span>
      </div>
    </div>
  );
};

export default CandidateJobs; 