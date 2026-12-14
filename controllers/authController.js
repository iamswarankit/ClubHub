const bcrypt = require('bcrypt');
const { readJSON, writeJSON } = require('../utils/fileHandler');
const generateId = require('../utils/generateId');

function isCollegeEmail(email) {
  return /^[a-zA-Z0-9._%+-]+@iiitr\.ac\.in$/.test(String(email).toLowerCase().trim());
}

async function seedAdmin() {
  const users = await readJSON('users.json');
  const hasAdmin = users.some((item) => item.role === 'admin');
  if (!hasAdmin) {
    const password = await bcrypt.hash('admin123', 10);
    users.push({
      id: generateId(),
      name: 'Admin User',
      email: 'admin@iiitr.ac.in',
      password,
      role: 'admin',
    });
    await writeJSON('users.json', users);
  }
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required.' });
    }

    if (!isCollegeEmail(email)) {
      return res.status(400).json({ success: false, message: 'Email must follow collegeId@iiitr.ac.in.' });
    }

    const users = await readJSON('users.json');
    const existingUser = users.find((user) => user.email.toLowerCase() === email.toLowerCase());
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'Email is already registered.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: generateId(),
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      role: 'student',
    };
    users.push(user);
    await writeJSON('users.json', users);

    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    res.json({ success: true, message: 'Registration successful.', user: req.session.user });
  } catch (error) {
    next(error);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    if (!isCollegeEmail(email)) {
      return res.status(400).json({ success: false, message: 'Email must follow collegeId@iiitr.ac.in.' });
    }

    const users = await readJSON('users.json');
    const user = users.find((item) => item.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password);
    if (!passwordMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    req.session.user = { id: user.id, name: user.name, email: user.email, role: user.role };
    res.json({ success: true, message: 'Login successful.', user: req.session.user });
  } catch (error) {
    next(error);
  }
}

function logout(req, res) {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ success: false, message: 'Could not log out.' });
    }
    res.json({ success: true, message: 'Logout successful.' });
  });
}

function currentUser(req, res) {
  if (req.session && req.session.user) {
    return res.json({ success: true, user: req.session.user });
  }
  res.status(200).json({ success: true, user: null });
}

module.exports = { seedAdmin, register, login, logout, currentUser };