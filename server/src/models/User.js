const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const validator = require('validator');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: function() { return this.role !== 'organization'; },
    trim: true
  },
  email: {
    type: String,
    required: function() { return this.role !== 'organization'; },
    unique: true,
    lowercase: true,
    validate: [validator.isEmail, 'Please provide a valid email']
  },
  password: {
    type: String,
    required: [true, 'Please provide a password'],
    minlength: 3,
    select: false
  },
  role: {
    type: String,
    enum: ['candidate', 'organization'],
    default: 'candidate'
  },
  
  // Organization Details (only required if role is 'organization')
  organizationDetails: {
    name: {
      type: String,
      required: function() { return this.role === 'organization'; },
      trim: true
    },
    email: {
      type: String,
      required: function() { return this.role === 'organization'; },
      validate: [validator.isEmail, 'Please provide a valid organization email']
    },
    phone: String,
    website: String,
    location: String,
    industry: String,
    size: {
      type: String,
      enum: ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']
    },
    yearFounded: Number,
    description: String,
    logoUrl: String,
    specializations: [String],
    recruiterDetails: {
      name: String,
      email: String,
      role: String
    }
  },
  
  // Personal Details (only used if role is 'candidate')
  mobile: String,
  dateOfBirth: Date,
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other']
  },
  linkedinUrl: String,
  githubUrl: String,

  // Professional Details (only used if role is 'candidate')
  currentJobTitle: String,
  currentCompany: String,
  yearsOfExperience: Number,
  jobLocation: String,
  preferredRoles: [String],

  // Educational Background (only used if role is 'candidate')
  highestQualification: String,
  degreeName: String,
  institution: String,
  yearOfPassing: Number,
  gpa: String,

  // Skills (only used if role is 'candidate')
  technicalSkills: [String],
  softSkills: [String],
  languages: [{
    name: String,
    proficiency: {
      type: String,
      enum: ['Native', 'Fluent', 'Intermediate', 'Basic']
    }
  }],

  // Projects (only used if role is 'candidate')
  projects: [{
    name: String,
    description: String,
    technologies: [String],
    link: String
  }],

  // Job Preferences (only used if role is 'candidate')
  employmentType: [{
    type: String,
    enum: ['Full-time', 'Part-time', 'Contract', 'Internship', 'Remote']
  }],
  preferredLocations: [String],
  expectedSalaryRange: String,

  // Resume (only used if role is 'candidate')
  resumeUrl: String,
  
  // Add followers and following arrays for social features
  followers: [
    {
      _id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      name: String,
      about: String,
      avatar: String
    }
  ],
  following: [
    {
      _id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      name: String,
      about: String,
      avatar: String
    }
  ],
  
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Method to check if password matches
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User; 