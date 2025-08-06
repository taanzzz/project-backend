// 📁 File: api/middlewares/auth.middleware.js

const jwt = require('jsonwebtoken');

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).send({ message: "Unauthorized access" });
  }
  const token = authHeader.split(" ")[1];
  jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
    if (err) {
      return res.status(403).send({ message: "Forbidden access" });
    }
    req.decoded = decoded; // Attaches { email, role } to the request
    next();
  });
};

const verifyContributor = (req, res, next) => {
    if (req.decoded?.role !== 'Contributor') {
        return res.status(403).send({ message: 'Forbidden access: Contributor role required' });
    }
    next();
};


// --- Solution: Add the verifyAdmin middleware function ---
const verifyAdmin = (req, res, next) => {
    if (req.decoded?.role !== 'Admin') { // Changed to 'Administrator'
        return res.status(403).send({ message: 'Forbidden access: Admin role required' });
    }
    next();
};
// You can add verifyAdmin and verifyContributor middleware here later

module.exports = { verifyToken, verifyAdmin, verifyContributor };