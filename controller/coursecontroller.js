const fs = require('fs');
const jwt = require('jsonwebtoken');

const JWT_SECRET = 'yemerajwtsecrethai';

function getCourses(req, res) {
    res.render('courses.ejs');
}

function enrollCourse(req, res) {
    const token = req.cookies['jwt-token'];
    if (!token) {
        return res.status(401).json({ message: 'Please log in first' });
    }

    let decoded;
    try {
        decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
        return res.status(401).json({ message: 'Invalid or expired session' });
    }

    const { courseName } = req.body;
    const allusers = JSON.parse(fs.readFileSync('users.json', 'utf-8'));
    const user = allusers.find(u => u.email === decoded.useremail);

    if (!user) {
        return res.status(404).json({ message: 'User not found' });
    }

    if (!user.courses) {
        user.courses = [];
    }

    if (!user.courses.includes(courseName)) {
        user.courses.push(courseName);
        fs.writeFileSync('users.json', JSON.stringify(allusers, null, 2), 'utf-8');
    }

    res.json({ message: 'Enrolled successfully', courses: user.courses });
}

module.exports = { getCourses, enrollCourse };
