const config = require('./config');
const express = require('express');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');

const app = express();
app.use(
  cors({
    origin: config.clientUrl
  })
);
app.use(express.json());
app.use('/uploads/avatar', express.static(path.join(__dirname, 'uploads', 'avatar')));
app.use('/uploads/logos', express.static(path.join(__dirname, 'uploads', 'logos')));

app.get('/api/health', (req, res) =>
  res.json({ success: true, message: 'HireSphere API is running' })
);
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/files', require('./routes/fileRoutes'));
app.use('/api/companies', require('./routes/companyRoutes'));
app.use('/api/jobs', require('./routes/jobRoutes'));
app.use('/api/applications', require('./routes/applicationRoutes'));
app.use('/api/interviews', require('./routes/interviewRoutes'));
app.use('/api/feedback', require('./routes/feedbackRoutes'));
app.use('/api/notifications', require('./routes/notificationRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/reports', require('./routes/reportRoutes'));
app.use((req, res) => res.status(404).json({ success: false, message: 'API route not found' }));
app.use((err, req, res, next) => {
  if (err.name === 'MulterError')
    return res.status(400).json({ success: false, message: err.message });
  if (err.name === 'ValidationError')
    return res.status(400).json({ success: false, message: err.message });
  console.error(err);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Server error' });
});

mongoose
  .connect(config.mongoUri)
  .then(() =>
    app.listen(config.port, '0.0.0.0', () =>
      console.log(`HireSphere API listening on ${config.port}`)
    )
  )
  .catch((error) => {
    console.error('Could not connect to MongoDB:', error.message);
    process.exit(1);
  });
