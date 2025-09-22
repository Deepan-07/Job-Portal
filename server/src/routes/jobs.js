const router = require('express').Router();
const Job = require('../models/Job');
const auth = require('../middleware/auth');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Multer setup for resume upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});
const upload = multer({ storage });

// Get all jobs (for candidates)
router.get('/', async (req, res) => {
  try {
    const jobs = await Job.find({ status: 'open' })
      .populate('organization', 'name organizationDetails')
      .sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get jobs posted by the logged-in organization
router.get('/company', auth, async (req, res) => {
  try {
    const jobs = await Job.find({ organization: req.user.id })
      .sort({ createdAt: -1 });
    res.json(jobs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Candidate gets jobs they've applied to
router.get('/applied', auth, async (req, res) => {
  try {
    console.log('Fetching applied jobs for user:', req.user); // Debug log
    // Validate user and role
    if (!req.user || (!req.user.id && !req.user._id)) {
      console.error('No user or user id in request');
      return res.status(401).json({ message: 'User not authenticated' });
    }
    const userId = new mongoose.Types.ObjectId(req.user.id || req.user._id);
    console.log('Looking for jobs with applicant:', userId);
    if (req.user.role !== 'candidate') return res.status(403).json({ message: 'Only candidates' });
    let jobs = [];
    try {
      // Log all jobs and their applicants for debugging
      const allJobs = await Job.find().populate('organization', 'name organizationDetails');
      allJobs.forEach(job => {
        console.log('Job:', job.title, 'Applicants:', job.applicants);
      });
      jobs = await Job.find({ 'applicants.candidate': userId })
        .populate('organization', 'name organizationDetails');
      console.log('Jobs found for user:', jobs.map(j => j.title));
    } catch (queryErr) {
      console.error('Query error in /jobs/applied:', queryErr);
      return res.status(500).json({ message: 'Database query error: ' + queryErr.message });
    }
    res.json(jobs);
  } catch (err) {
    console.error('Error in /jobs/applied:', err); // Debug log
    res.status(500).json({ message: err.message, stack: err.stack });
  }
});

// Get single job
router.get('/:id', async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('organization', 'name organizationDetails');
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    res.json(job);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create job (organization only)
router.post('/', auth, async (req, res) => {
  try {
    if (req.user.role !== 'organization' && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Only organizations can post jobs' });
    }
    const newJob = new Job({
      ...req.body,
      organization: req.user.id,
      postedBy: req.user.id
    });
    const savedJob = await newJob.save();
    res.status(201).json(savedJob);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Update job
router.patch('/:id', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    if (job.organization.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this job' });
    }
    const updatedJob = await Job.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true }
    );
    res.json(updatedJob);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// Delete job
router.delete('/:id', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    if (job.organization.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this job' });
    }
    await job.remove();
    res.json({ message: 'Job deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Candidate applies for a job (with optional resume upload)
router.post('/:id/apply', auth, upload.single('resume'), async (req, res) => {
  try {
    if (req.user.role !== 'candidate') {
      return res.status(403).json({ message: 'Only candidates can apply' });
    }
    const job = await Job.findById(req.params.id);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    // Check if already applied
    const applicantIndex = job.applicants.findIndex(a => a.candidate.toString() === req.user.id);
    if (applicantIndex !== -1) {
      // Already applied: update resume if new file uploaded
      if (req.file) {
        // Delete old resume file if exists
        const oldResumeUrl = job.applicants[applicantIndex].resumeUrl;
        if (oldResumeUrl) {
          // Remove leading slash if present to avoid double uploads in path
          const normalizedResumeUrl = oldResumeUrl.replace(/^\\?\//, '').replace(/^\//, '');
          const oldPath = path.join(__dirname, '../../', normalizedResumeUrl);
          fs.unlink(oldPath, err => { /* ignore error */ });
        }
        job.applicants[applicantIndex].resumeUrl = `/uploads/${req.file.filename}`;
      }
      await job.save();
      return res.json({ message: 'Resume updated successfully' });
    }
    // New application
    const applicant = {
      candidate: new mongoose.Types.ObjectId(req.user.id),
      resumeUrl: req.file ? `/uploads/${req.file.filename}` : undefined
    };
    job.applicants.push(applicant);
    await job.save();
    res.json({ message: 'Applied successfully' });
  } catch (err) {
    console.error('Error in /jobs/:id/apply:', err);
    res.status(500).json({ message: err.message, stack: err.stack });
  }
});

// Get applicants for a job (organization only)
router.get('/:id/applicants', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.id).populate('applicants.candidate', 'name email avatar organizationDetails');
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.organization.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    res.json(job.applicants);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Organization updates applicant status (viewed/rejected)
router.patch('/:jobId/applicants/:studentId', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.organization.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const applicant = job.applicants.find(a => a.candidate.toString() === req.params.studentId);
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });
    if (req.body.status && ['viewed', 'rejected'].includes(req.body.status)) {
      applicant.status = req.body.status;
    }
    await job.save();
    res.json({ message: 'Applicant status updated' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Organization marks applicant as viewed (when viewing profile/resume)
router.patch('/:jobId/applicants/:studentId/viewed', auth, async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) return res.status(404).json({ message: 'Job not found' });
    if (job.organization.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    const applicant = job.applicants.find(a => a.candidate.toString() === req.params.studentId);
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });
    if (applicant.status !== 'rejected') {
      applicant.status = 'viewed';
      await job.save();
    }
    res.json({ message: 'Applicant marked as viewed' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router; 