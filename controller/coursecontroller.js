const jwt = require('jsonwebtoken');
const User = require('../models/userschema');
const Registration = require('../models/registerationschema');
const Course = require('../models/courseschema');

const JWT_SECRET = process.env.JWT_SECRET || 'yemerajwtsecrethai';
const COOKIE_NAME = 'jwt-token';

/**
 * Read and verify the JWT cookie, identify the user by email from the token,
 * and fetch the actual User document from MongoDB.
 */
async function getUserFromJwtCookie(req) {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    if (!token) {
        return null;
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        const tokenEmail = decoded.useremail || decoded.email;
        let user = null;

        if (tokenEmail) {
            user = await User.findOne({ email: String(tokenEmail).trim().toLowerCase() })
                .select('-password')
                .lean();
        } else if (decoded.userId) {
            user = await User.findById(decoded.userId).select('-password').lean();
        }

        return user || null;
    } catch (err) {
        return null;
    }
}

async function getCourses(req, res) {
    try {
        const user = await getUserFromJwtCookie(req);
        let enrolledCourses = [];

        if (user) {
            const registrations = await Registration.find({ user: user._id })
                .select('courseName -_id')
                .lean();
            enrolledCourses = registrations.map((reg) => reg.courseName);
        }

        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        return res.render('courses.ejs', { user, enrolledCourses });
    } catch (err) {
        console.error('Error loading courses:', err.message);
        return res.status(500).render('courses.ejs', { user: null, enrolledCourses: [] });
    }
}

async function enrollCourse(req, res) {
    try {
        const user = await getUserFromJwtCookie(req);
        if (!user) {
            return res.status(401).json({
                message: 'Please log in to enroll in a course.',
                requiresAuth: true
            });
        }

        const courseName = req.body && req.body.courseName ? String(req.body.courseName).trim() : '';
        const coursePrice = req.body && req.body.coursePrice ? String(req.body.coursePrice).trim() : '';
        const courseCategory = req.body && req.body.courseCategory ? String(req.body.courseCategory).trim() : '';

        if (!courseName) {
            return res.status(400).json({ message: 'Course name is required.' });
        }

        const existingRegistration = await Registration.findOne({
            user: user._id,
            courseName
        }).lean();

        if (existingRegistration) {
            return res.status(409).json({
                message: 'You are already enrolled in this course.',
                alreadyEnrolled: true
            });
        }

        const courseDoc = await Course.findOne({ name: courseName }).select('_id').lean();

        const registration = new Registration({
            user: user._id,
            userName: user.name,
            userEmail: user.email,
            course: courseDoc ? courseDoc._id : undefined,
            courseName,
            coursePrice,
            courseCategory,
            enrollmentDate: new Date(),
            status: 'Enrolled'
        });

        await registration.save();

        return res.status(201).json({
            message: `Successfully enrolled in ${courseName}.`,
            registration: {
                user: registration.user,
                courseName: registration.courseName,
                enrollmentDate: registration.enrollmentDate,
                status: registration.status
            }
        });
    } catch (err) {
        if (err && err.code === 11000) {
            return res.status(409).json({
                message: 'You are already enrolled in this course.',
                alreadyEnrolled: true
            });
        }

        console.error('Enrollment error:', err.message);
        return res.status(500).json({
            message: 'Failed to complete enrollment. Please try again.'
        });
    }
}

module.exports = { getCourses, enrollCourse };
