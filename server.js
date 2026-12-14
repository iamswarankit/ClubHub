const express = require('express');
const path = require('path');
const session = require('express-session');
const authRoutes = require('./routes/authRoutes');
const clubRoutes = require('./routes/clubRoutes');
const eventRoutes = require('./routes/eventRoutes');
const participationRoutes = require('./routes/participationRoutes');
const checklistRoutes = require('./routes/checklistRoutes');
const feedbackRoutes = require('./routes/feedbackRoutes');
const { errorHandler } = require('./middleware/errorMiddleware');
const { requireAdmin } = require('./middleware/adminMiddleware');
const { requireAuth } = require('./middleware/authMiddleware');
const { seedAdmin } = require('./controllers/authController');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: 'clubhub-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 1000 * 60 * 60 * 2,
      httpOnly: true,
    },
  })
);

app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/auth', authRoutes);
app.use('/api/clubs', clubRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/participation', participationRoutes);
app.use('/api/checklist', checklistRoutes);
app.use('/api/feedback', feedbackRoutes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'register.html'));
});

app.get('/student-dashboard', requireAuth, (req, res) => {
  if (req.session.user?.role === 'admin') {
    return res.redirect('/admin-dashboard');
  }
  res.sendFile(path.join(__dirname, 'views', 'student-dashboard.html'));
});

app.get('/admin-dashboard', requireAuth, (req, res) => {
  if (req.session.user?.role !== 'admin') {
    return res.redirect('/student-dashboard');
  }
  res.sendFile(path.join(__dirname, 'views', 'admin-dashboard.html'));
});

app.use(errorHandler);

seedAdmin()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`ClubHub server is running at http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Failed to seed admin user:', error);
    process.exit(1);
  });
