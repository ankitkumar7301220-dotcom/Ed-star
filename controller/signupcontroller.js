const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../models/userschema');

const JWT_SECRET = process.env.JWT_SECRET || 'yemerajwtsecrethai';
const COOKIE_NAME = 'jwt-token';
const BASE_COOKIE_OPTIONS = {
    httpOnly: true,
    sameSite: 'lax',
    path: '/'
};

function getCookieOptions(remember) {
    const oneDay = 24 * 60 * 60 * 1000;
    return {
        ...BASE_COOKIE_OPTIONS,
        maxAge: remember ? 7 * oneDay : oneDay
    };
}

/**
 * Verify the JWT cookie and return safe user data from MongoDB, or null if unauthenticated.
 */
async function getAuthenticatedUser(req) {
    const token = req.cookies && req.cookies[COOKIE_NAME];
    if (!token) {
        return null;
    }

    try {
        const decoded = jwt.verify(token, JWT_SECRET);
        let user = null;

        if (decoded.userId) {
            user = await User.findById(decoded.userId).select('-password').lean();
        } else if (decoded.useremail) {
            user = await User.findOne({ email: String(decoded.useremail).toLowerCase() })
                .select('-password')
                .lean();
        }

        if (!user) {
            return null;
        }

        return {
            _id: user._id,
            name: user.name,
            email: user.email
        };
    } catch (err) {
        return null;
    }
}

async function signup(req, res) {
    try {
        const rawName = req.body.name || req.body.username || req.body.fullname || req.body.user_name || '';
        const rawEmail = req.body.email || req.body.useremail || req.body.user_email || '';
        const rawContact = req.body.contact || req.body.usercontact || req.body.phone || req.body.mobile || req.body.number || '';
        const password = req.body.password || req.body.userpassword || req.body.userpass || req.body.user_password || '';
        const confirmPassword = req.body.confirmPassword;

        const name = String(rawName).trim();
        const email = String(rawEmail).trim().toLowerCase();
        const contact = String(rawContact).trim();

        const formData = { name, email, contact };

        if (!name || !email || !contact || !password) {
            return res.status(400).render('signup.ejs', {
                error: 'All fields (name, email, contact, and password) are required.',
                formData
            });
        }

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            return res.status(400).render('signup.ejs', {
                error: 'Please enter a valid email address.',
                formData
            });
        }

        const digitsOnly = contact.replace(/[\s\-+()]/g, '');
        if (!/^\d{7,15}$/.test(digitsOnly)) {
            return res.status(400).render('signup.ejs', {
                error: 'Please enter a valid contact number.',
                formData
            });
        }

        if (confirmPassword !== undefined && password !== confirmPassword) {
            return res.status(400).render('signup.ejs', {
                error: 'Passwords do not match.',
                formData
            });
        }

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(409).render('signup.ejs', {
                error: 'An account with this email already exists. Please log in.',
                formData
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = new User({
            name,
            email,
            contact,
            password: hashedPassword
        });

        await newUser.save();
        return res.redirect('/login');
    } catch (err) {
        if (err && err.code === 11000) {
            return res.status(409).render('signup.ejs', {
                error: 'An account with this email already exists. Please log in.',
                formData: {
                    name: req.body.name || '',
                    email: req.body.email || '',
                    contact: req.body.contact || ''
                }
            });
        }

        if (err && err.name === 'ValidationError') {
            return res.status(400).render('signup.ejs', {
                error: 'Please provide valid registration details.',
                formData: {
                    name: req.body.name || '',
                    email: req.body.email || '',
                    contact: req.body.contact || ''
                }
            });
        }

        console.error('Signup error:', err.message);
        return res.status(500).render('signup.ejs', {
            error: 'Registration failed due to a server error. Please try again.',
            formData: {
                name: req.body.name || '',
                email: req.body.email || '',
                contact: req.body.contact || ''
            }
        });
    }
}

async function login(req, res) {
    try {
        const rawEmail = req.body.email || req.body.useremail || req.body.user_email || '';
        const password = req.body.password || req.body.userpassword || req.body.userpass || req.body.user_password || '';
        const remember = Boolean(req.body.remember);

        const email = String(rawEmail).trim().toLowerCase();

        if (!email || !password) {
            return res.status(400).render('login.ejs', {
                error: 'Please enter both email and password.',
                email
            });
        }

        const user = await User.findOne({ email });
        if (!user) {
            return res.status(401).render('login.ejs', {
                error: 'Invalid email or password.',
                email
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).render('login.ejs', {
                error: 'Invalid email or password.',
                email
            });
        }

        const token = jwt.sign(
            {
                userId: user._id.toString(),
                username: user.name,
                useremail: user.email
            },
            JWT_SECRET,
            { expiresIn: remember ? '7d' : '1d' }
        );

        res.cookie(COOKIE_NAME, token, getCookieOptions(remember));
        return res.redirect('/home');
    } catch (err) {
        console.error('Login error:', err.message);
        return res.status(500).render('login.ejs', {
            error: 'Login failed due to a server error. Please try again.',
            email: req.body.email || ''
        });
    }
}

function logout(req, res) {
    res.clearCookie(COOKIE_NAME, BASE_COOKIE_OPTIONS);
    res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    return res.redirect('/');
}

module.exports = {
    signup,
    login,
    logout,
    getAuthenticatedUser
};
