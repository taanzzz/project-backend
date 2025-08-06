// 📁 File: api/middlewares/verifyAdminOrContributor.js

const verifyAdminOrContributor = (req, res, next) => {
    const { role } = req.decoded;
    if (role === 'Admin' || role === 'Contributor') {
        next();
    } else {
        return res.status(403).send({ message: 'Forbidden access: Admin or Contributor role required.' });
    }
};

module.exports = verifyAdminOrContributor;