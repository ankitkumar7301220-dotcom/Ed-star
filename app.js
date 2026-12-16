const express = require('express');
const cookieParser = require('cookie-parser');
const mongoose = require('mongoose');
const { getHome } = require('./controller/homecontroller');
const { getCourses, enrollCourse } = require('./controller/coursecontroller');
const { signup, login, logout } = require('./controller/signupcontroller');

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/edstarDB';

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set('view engine', 'ejs');

app.get('/', getHome);
app.get('/home', getHome);

app.get('/courses', getCourses);
app.post('/enroll', enrollCourse);

app.get('/about', (req, res) => {
    res.render('about.ejs');
});

app.get('/team', (req, res) => {
    res.render('team.ejs');
});

app.get('/privacy', (req, res) => {
    res.render('privacy.ejs');
});

app.get('/privacypolicy', (req, res) => {
    res.render('privacy.ejs');
});

app.get('/signup', (req, res) => {
    res.render('signup.ejs', { error: null, formData: {} });
});

app.post('/signup', signup);

app.get('/login', (req, res) => {
    res.render('login.ejs', { error: null, email: '' });
});

app.post('/login', login);
app.post('/logout', logout);

mongoose.connect(MONGO_URI)
    .then(() => {
        console.log('Connected to MongoDB');
        app.listen(PORT, () => {
            console.log(`Server running on http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('MongoDB connection error:', err.message);
        process.exit(1);
    });
