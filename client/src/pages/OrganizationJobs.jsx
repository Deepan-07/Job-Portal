import React, { useState, useEffect } from 'react';
import { Plus, Edit2, Eye, MapPin, Clock, Briefcase, IndianRupee } from 'lucide-react';
import { jobService, API_URL } from '../services/networkService';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const initialForm = {
  title: '',
  location: '',
  type: '',
  salary: '',
  description: '',
  responsibilities: [''],
  requirements: [''],
  skills: [''],
};

const OrganizationJobs = () => {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [editIndex, setEditIndex] = useState(null);
  const [showApplicants, setShowApplicants] = useState(null); // jobId or null
  const [applicants, setApplicants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [viewingProfile, setViewingProfile] = useState(null); // applicant user object
  const navigate = useNavigate();

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const data = await jobService.getCompanyJobs();
      setJobs(data);
    } finally {
      setLoading(false);
    }
  };

  const handleFormChange = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleArrayChange = (field, idx, value) => {
    setForm(prev => {
      const arr = [...prev[field]];
      arr[idx] = value;
      return { ...prev, [field]: arr };
    });
  };

  const handleAddArrayItem = (field) => {
    setForm(prev => ({ ...prev, [field]: [...prev[field], ''] }));
  };

  const handleRemoveArrayItem = (field, idx) => {
    setForm(prev => {
      const arr = prev[field].filter((_, i) => i !== idx);
      return { ...prev, [field]: arr.length ? arr : [''] };
    });
  };

  // Edit job
  const handleEdit = (idx) => {
    const job = jobs[idx];
    setForm({
      ...job,
      responsibilities: job.responsibilities || [''],
      requirements: job.requirements || [''],
      skills: job.skills || [''],
    });
    setShowForm(true);
    setEditIndex(idx);
  };

  // Delete job
  const handleDelete = async (idx) => {
    const job = jobs[idx];
    await jobService.deleteJob(job._id);
    fetchJobs();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editIndex !== null) {
      await jobService.updateJob(jobs[editIndex]._id, form);
    } else {
      await jobService.createJob(form);
    }
    setShowForm(false);
    setForm(initialForm);
    setEditIndex(null);
    fetchJobs();
  };

  // Applications
  const handleShowApplicants = async (jobId) => {
    setShowApplicants(jobId);
    setViewingProfile(null);
    const data = await jobService.getJobApplicants(jobId);
    setApplicants(data);
  };

  // Helper to get absolute resume URL
  const getResumeUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `${API_URL.replace('/api','')}${url}`;
  };

  const handleViewProfile = async (applicant) => {
    if (applicant.resumeUrl) {
      if (applicant.status !== 'rejected') {
        try {
          await axios.patch(`${API_URL}/jobs/${showApplicants}/applicants/${applicant.candidate._id}/viewed`, {}, {
            headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
          });
          setApplicants(prev => prev.map(a =>
            a.candidate._id === applicant.candidate._id ? { ...a, status: 'viewed' } : a
          ));
        } catch (err) { /* ignore error */ }
      }
      window.open(getResumeUrl(applicant.resumeUrl), '_blank', 'noopener,noreferrer');
    } else {
      alert('No resume uploaded by this applicant.');
    }
  };

  const handleCloseProfile = () => {
    setViewingProfile(null);
  };

  const handleCloseApplicants = () => {
    setShowApplicants(null);
    setViewingProfile(null);
  };

  const handleRejectApplicant = async (jobId, candidateId) => {
    await jobService.updateApplicantStatus(jobId, candidateId, 'rejected');
    setApplicants(prev => prev.map(a =>
      a.candidate._id === candidateId ? { ...a, status: 'rejected' } : a
    ));
  };

  // Open resume in new tab when viewingProfile is set and resumeUrl exists
  useEffect(() => {
    if (viewingProfile && viewingProfile.resumeUrl) {
      window.open(viewingProfile.resumeUrl, '_blank', 'noopener,noreferrer');
    }
  }, [viewingProfile]);

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h2 style={{ fontSize: 24, fontWeight: 700 }}>Manage Internship Listings</h2>
        {(!showApplicants && !viewingProfile) && (
          <button onClick={() => { setShowForm(true); setForm(initialForm); setEditIndex(null); }} style={{ background: '#2563eb', color: '#fff', padding: '10px 20px', borderRadius: 8, border: 'none', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 500, cursor: 'pointer' }}>
            <Plus size={20} /> Post New Job/Internship
          </button>
        )}
      </div>
      {showForm ? (
        <form onSubmit={handleSubmit} style={{ background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px #0001', padding: 32, marginBottom: 32, maxWidth: 700, margin: '0 auto 32px auto' }}>
          <h2 style={{ marginBottom: 24 }}>{editIndex !== null ? 'Edit Internship' : 'Post New Internship'}</h2>
          <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
            <div style={{ flex: 1 }}>
              <label>Job Title*</label>
              <input type="text" required placeholder="e.g. Frontend Developer Intern" value={form.title} onChange={e => handleFormChange('title', e.target.value)} style={{ width: '100%', padding: 8, marginBottom: 8 }} />
            </div>
            <div style={{ flex: 1 }}>
              <label>Location*</label>
              <input type="text" required placeholder="e.g. San Francisco, CA or Remote" value={form.location} onChange={e => handleFormChange('location', e.target.value)} style={{ width: '100%', padding: 8, marginBottom: 8 }} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
            <div style={{ flex: 1 }}>
              <label>Job Type*</label>
              <select required value={form.type} onChange={e => handleFormChange('type', e.target.value)} style={{ width: '100%', padding: 8, marginBottom: 8 }}>
                <option value="">Select a job type</option>
                <option value="internship">Internship</option>
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="contract">Contract</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label>Salary*</label>
              <input type="text" required placeholder="e.g. 10,000 - 20,000 per month" value={form.salary} onChange={e => handleFormChange('salary', e.target.value)} style={{ width: '100%', padding: 8, marginBottom: 8 }} />
            </div>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>Description*</label>
            <textarea required placeholder="Provide a detailed description of the internship position..." value={form.description} onChange={e => handleFormChange('description', e.target.value)} style={{ width: '100%', padding: 8, minHeight: 80 }} />
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>Responsibilities*</label>
            {form.responsibilities.map((r, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                <input type="text" required placeholder="Add a responsibility" value={r} onChange={e => handleArrayChange('responsibilities', idx, e.target.value)} style={{ flex: 1, padding: 8 }} />
                <button type="button" onClick={() => handleRemoveArrayItem('responsibilities', idx)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 18, cursor: 'pointer' }}>×</button>
              </div>
            ))}
            <button type="button" onClick={() => handleAddArrayItem('responsibilities')} style={{ color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, marginTop: 4 }}>+ Add responsibility</button>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>Requirements*</label>
            {form.requirements.map((r, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                <input type="text" required placeholder="Add a requirement" value={r} onChange={e => handleArrayChange('requirements', idx, e.target.value)} style={{ flex: 1, padding: 8 }} />
                <button type="button" onClick={() => handleRemoveArrayItem('requirements', idx)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 18, cursor: 'pointer' }}>×</button>
              </div>
            ))}
            <button type="button" onClick={() => handleAddArrayItem('requirements')} style={{ color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, marginTop: 4 }}>+ Add requirement</button>
          </div>
          <div style={{ marginBottom: 16 }}>
            <label>Skills*</label>
            {form.skills.map((s, idx) => (
              <div key={idx} style={{ display: 'flex', gap: 8, marginBottom: 4 }}>
                <input type="text" required placeholder="Add a skill" value={s} onChange={e => handleArrayChange('skills', idx, e.target.value)} style={{ flex: 1, padding: 8 }} />
                <button type="button" onClick={() => handleRemoveArrayItem('skills', idx)} style={{ background: 'none', border: 'none', color: '#888', fontSize: 18, cursor: 'pointer' }}>×</button>
              </div>
            ))}
            <button type="button" onClick={() => handleAddArrayItem('skills')} style={{ color: '#2563eb', background: 'none', border: 'none', cursor: 'pointer', fontWeight: 500, marginTop: 4 }}>+ Add skill</button>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12 }}>
            <button type="button" onClick={() => { setShowForm(false); setEditIndex(null); }} style={{ background: '#f3f4f6', color: '#333', border: 'none', borderRadius: 6, padding: '8px 24px', fontWeight: 500 }}>Cancel</button>
            <button type="submit" style={{ background: '#2563eb', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 24px', fontWeight: 500 }}>{editIndex !== null ? 'Update Job' : 'Post Job'}</button>
          </div>
        </form>
      ) : showApplicants ? (
        viewingProfile ? (
          <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px #0001', padding: 32, marginBottom: 32, maxWidth: 700, margin: '0 auto 32px auto', position: 'relative' }}>
            <button onClick={handleCloseProfile} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', color: '#2563eb', fontWeight: 700, fontSize: 32, cursor: 'pointer', zIndex: 10, width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', transition: 'background-color 0.2s' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#f3f4f6'} onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}>×</button>
            <button onClick={() => setViewingProfile(null)} style={{ marginBottom: 16, background: '#f3f4f6', color: '#2563eb', border: 'none', borderRadius: 6, padding: '6px 18px', fontWeight: 500 }}>Back to Applicants</button>
            <h2>Applicant Profile</h2>
            <div style={{ marginTop: 24 }}>
              <div style={{ fontWeight: 600, fontSize: 20 }}>{viewingProfile.name || viewingProfile.organizationDetails?.name || viewingProfile.email}</div>
              <div style={{ color: '#888', fontSize: 15, marginBottom: 12 }}>{viewingProfile.email}</div>
              {/* Add more profile details as needed */}
              {viewingProfile.role === 'candidate' && (
                <>
                  <div><b>Mobile:</b> {viewingProfile.mobile || '-'}</div>
                  <div><b>LinkedIn:</b> {viewingProfile.linkedinUrl || '-'}</div>
                  <div><b>Skills:</b> {(viewingProfile.technicalSkills || []).join(', ')}</div>
                  <div><b>Education:</b> {viewingProfile.degreeName} at {viewingProfile.institution} ({viewingProfile.yearOfPassing})</div>
                </>
              )}
              {/* Add more fields as needed */}
            </div>
            <button onClick={async () => { await handleRejectApplicant(showApplicants, viewingProfile._id); setViewingProfile(null); }} style={{ marginTop: 24, background: '#e11d48', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 24px', fontWeight: 500 }}>Reject</button>
          </div>
        ) : (
          <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px #0001', padding: 32, marginBottom: 32, maxWidth: 700, margin: '0 auto 32px auto', position: 'relative' }}>
            {/* Close button outside the applicant list */}
            <button onClick={handleCloseApplicants} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', color: '#2563eb', fontWeight: 700, fontSize: 32, cursor: 'pointer', zIndex: 10, width: '40px', height: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%', transition: 'background-color 0.2s' }} onMouseEnter={(e) => e.target.style.backgroundColor = '#f3f4f6'} onMouseLeave={(e) => e.target.style.backgroundColor = 'transparent'}>×</button>
            <h2 style={{ marginBottom: 32 }}>Applicants</h2>
            {applicants.length === 0 ? <div>No applicants yet.</div> : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {applicants.map((a) => (
                  <li key={a.candidate._id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, marginBottom: 24, background: '#f9fafb', borderRadius: 10, padding: 20, boxShadow: '0 1px 4px #0001' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                      <div style={{ width: 48, height: 48, borderRadius: '50%', background: '#2563eb', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 22 }}>
                        {(a.candidate.name || a.candidate.organizationDetails?.name || a.candidate.email)[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 18 }}>{a.candidate.name || a.candidate.organizationDetails?.name || a.candidate.email}</div>
                        <div style={{ color: '#888', fontSize: 15 }}>{a.candidate.email}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 12 }}>
                      <button onClick={() => handleViewProfile(a)} style={{ background: '#f3f4f6', color: '#2563eb', border: 'none', borderRadius: 6, padding: '8px 24px', fontWeight: 500, fontSize: 16 }}>View Profile</button>
                      {a.status === 'rejected' ? (
                        <button disabled style={{ background: '#f3f4f6', color: '#e11d48', border: 'none', borderRadius: 6, padding: '8px 24px', fontWeight: 500, fontSize: 16, cursor: 'not-allowed' }}>Rejected</button>
                      ) : (
                        <button onClick={() => handleRejectApplicant(showApplicants, a.candidate._id)} style={{ background: '#e11d48', color: '#fff', border: 'none', borderRadius: 6, padding: '8px 24px', fontWeight: 500, fontSize: 16 }}>Reject</button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )
      ) : (
        <>
          <div style={{ background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px #0001', padding: 24, marginBottom: 32 }}>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', background: '#f3f4f6', borderRadius: 8, padding: '8px 16px' }}>
                <input
                  type="text"
                  placeholder="Search by title, description or skills"
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  style={{ border: 'none', outline: 'none', background: 'transparent', flex: 1, fontSize: 16 }}
                />
              </div>
              <button style={{ background: '#f3f4f6', border: 'none', borderRadius: 8, padding: '8px 20px', color: '#333', fontWeight: 500, cursor: 'pointer' }}>
                Filters
              </button>
            </div>
          </div>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: 24,
            maxWidth: '100%',
          }}>
            {jobs
              .filter(job =>
                job.title.toLowerCase().includes(search.toLowerCase()) ||
                job.description.toLowerCase().includes(search.toLowerCase()) ||
                (job.skills || []).some(skill => skill.toLowerCase().includes(search.toLowerCase()))
              )
              .map((job, idx) => (
                <div key={job._id} style={{ background: '#fff', borderRadius: 12, boxShadow: '0 2px 8px #0001', padding: 24, minWidth: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <h3 style={{ fontSize: 18, fontWeight: 600 }}>{job.title}</h3>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button onClick={() => handleEdit(idx)} style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer' }}><Edit2 size={18} /></button>
                      <button onClick={() => handleShowApplicants(job._id)} style={{ background: 'none', border: 'none', color: '#2563eb', cursor: 'pointer' }}><Eye size={18} /></button>
                    </div>
                  </div>
                  <div style={{ color: '#555', fontSize: 15, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 16 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={16} /> {job.location}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={16} /> {job.type && job.type.replace('-', ' ')}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <IndianRupee size={16} /> {job.salary}
                    </span>
                  </div>
                  <p style={{ color: '#444', marginBottom: 12, fontSize: 15, minHeight: 40, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{job.description}</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
                    {(job.skills || []).map((skill, idx) => (
                      <span key={idx} style={{ background: '#f3f4f6', color: '#333', fontSize: 13, padding: '2px 10px', borderRadius: 8 }}>{skill}</span>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 14, color: '#888' }}>
                    <span>Posted: {new Date(job.createdAt).toLocaleDateString()}</span>
                    <a href="#" style={{ color: '#2563eb', textDecoration: 'none', fontWeight: 500 }}>{job.applicants ? job.applicants.length : 0} Applicants</a>
                  </div>
                </div>
              ))}
          </div>
        </>
      )}
    </div>
  );
};

export default OrganizationJobs;


