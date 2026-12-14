function requireAdmin(req, res, next) {
  if (req.session && req.session.user && req.session.user.role === 'admin') {
    return next();
  }
  res.status(403).json({ success: false, message: 'Admin access required.' });
}

module.exports = { requireAdmin };
