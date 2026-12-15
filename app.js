const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const { getCourses, enrollCourse } = require('./controller/coursecontroller');
const mongoose = require('mongoose');
const userSchema = require('./models/userschema');

const app = express();
const JWT_SECRET = 'yemerajwtsecrethai';

app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.set('view engine', 'ejs');

app.get('/', (req, res) => {
    res.render('home.ejs');
});

app.get('/about', (req, res) => {
    res.render('about.ejs');
});

app.get('/saveuser', async (req, res) => {
    const newuser = new userSchema({
        name: "John Doe",
        email: "john.doe@example.com",
        contact: "9876543210",
        password: "hashedpassword"
    });

    await newuser.save();
    res.send('User saved successfully');
});

app.get('/home', (req, res) => {
    res.render('home.ejs');
});

app.get('/courses', getCourses);

app.get('/privacypolicy', (req, res) => {
    res.render('privacypolicy.ejs');
});

app.get('/team', (req, res) => {
    res.render('team.ejs');
});

app.get('/signup', (req, res) => {
    res.render('signup.ejs');
});

app.get('/login', (req, res) => {
    res.render('login.ejs');
});

app.post('/signup', async (req, res) => {
    try {
        console.log('Received req.body:', req.body);

        const name = req.body.username || req.body.name || req.body.fullname || req.body.user_name;
        const email = req.body.useremail || req.body.email || req.body.user_email;
        const contact = req.body.usercontact || req.body.contact || req.body.phone || req.body.mobile || req.body.number;
        const password = req.body.userpassword || req.body.userpass || req.body.password || req.body.user_password;

        const missing = [];
        if (!name) missing.push('name');
        if (!email) missing.push('email');
        if (!contact) missing.push('contact');
        if (!password) missing.push('password');

        if (missing.length > 0) {
            return res.status(400).send(
                `Missing fields: ${missing.join(', ')} | Form se ye data aaya: ${JSON.stringify(req.body)}`
            );
        }

        const existinguser = await userSchema.findOne({ email: email });
        if (existinguser) {
            return res.send('User already exists');
        }

        let hashedpassword = await bcrypt.hash(password, 6);
        let newuser = new userSchema({
            name: name,
            email: email,
            contact: contact,
            password: hashedpassword
        });

        await newuser.save();

        const token = jwt.sign(
            { username: name, useremail: email },
            JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.cookie('jwt-token', token, {
            maxAge: 24 * 60 * 60 * 1000,
            httpOnly: true
        });

        res.redirect('/login');
    } catch (err) {
        console.log('Signup error:', err);
        res.status(500).send('Signup failed: ' + err.message);
    }
});

app.post('/login', async (req, res) => {
    try {
        const email = req.body.useremail || req.body.email || req.body.user_email;
        const password = req.body.userpassword || req.body.userpass || req.body.password || req.body.user_password;

        if (!email || !password) {
            return res.status(400).send('Missing email or password.');
        }

        const user = await userSchema.findOne({ email: email });
        if (!user) {
            return res.status(401).send('User not found');
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).send('Invalid password');
        }

        const token = jwt.sign(
            { username: user.name, useremail: user.email },
            JWT_SECRET,
            { expiresIn: '1d' }
        );

        res.cookie('jwt-token', token, {
            maxAge: 24 * 60 * 60 * 1000,
            httpOnly: true
        });

        res.redirect('/home');
    } catch (err) {
        console.log('Login error:', err);
        res.status(500).send('Login failed: ' + err.message);
    }
});

app.post('/enroll', enrollCourse);

mongoose.connect('mongodb://localhost:27017/edstarDB')
    .then(() => {
        console.log('Connected to MongoDB');
    })
    .catch((err) => {
        console.log('MongoDB connection error:', err);
    });

app.listen(5000, () => {
    console.log('Server running on http://localhost:5000');
});
