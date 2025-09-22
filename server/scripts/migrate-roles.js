const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || process.env.MONGODB_URI || 'mongodb://localhost:27017/internhub';

async function migrate() {
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection;

  console.log('Connected to MongoDB');
  const users = db.collection('users');
  const jobs = db.collection('jobs');
  const posts = db.collection('posts');

  // 1) Users: role student->candidate, company->organization
  const res1 = await users.updateMany({ role: 'student' }, { $set: { role: 'candidate' } });
  const res2 = await users.updateMany({ role: 'company' }, { $set: { role: 'organization' } });
  console.log('Users role updates:', { studentToCandidate: res1.modifiedCount, companyToOrganization: res2.modifiedCount });

  // 2) Users: rename companyDetails -> organizationDetails
  // Move fields if organizationDetails not present
  const cursorUsers = users.find({ companyDetails: { $exists: true } });
  let movedCompanyDetails = 0;
  while (await cursorUsers.hasNext()) {
    const u = await cursorUsers.next();
    const update = { $set: {}, $unset: {} };
    if (!u.organizationDetails) {
      update.$set.organizationDetails = u.companyDetails;
    }
    update.$unset.companyDetails = '';
    await users.updateOne({ _id: u._id }, update);
    movedCompanyDetails++;
  }
  console.log('Users companyDetails moved:', movedCompanyDetails);

  // 3) Jobs: rename company -> organization
  const res3 = await jobs.updateMany({ company: { $exists: true } }, [
    { $set: { organization: '$company' } },
    { $unset: 'company' }
  ]);
  console.log('Jobs company->organization updates (modified may be undefined for pipeline):', res3.modifiedCount ?? 'pipeline');

  // 4) Jobs: applicants.student -> applicants.candidate
  const jobsCursor = jobs.find({ 'applicants.student': { $exists: true } });
  let updatedApplicants = 0;
  while (await jobsCursor.hasNext()) {
    const j = await jobsCursor.next();
    const newApplicants = (j.applicants || []).map(a => {
      if (a.student) {
        a.candidate = a.student;
        delete a.student;
      }
      return a;
    });
    await jobs.updateOne({ _id: j._id }, { $set: { applicants: newApplicants } });
    updatedApplicants++;
  }
  console.log('Jobs applicants student->candidate updated:', updatedApplicants);

  // 5) Posts/comments populations reference organizationDetails now. No schema field rename needed on posts themselves.

  await mongoose.disconnect();
  console.log('Migration complete');
}

migrate().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
