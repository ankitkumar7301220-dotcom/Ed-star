const { getAuthenticatedUser } = require('./signupcontroller');

async function getHome(req, res) {
    try {
        const user = await getAuthenticatedUser(req);
        res.set('Cache-Control', 'no-store, no-cache, must-revalidate, private');
        return res.render('home.ejs', { user });
    } catch (err) {
        console.error('Home page error:', err.message);
        return res.render('home.ejs', { user: null });
    }
}

module.exports = { getHome };
