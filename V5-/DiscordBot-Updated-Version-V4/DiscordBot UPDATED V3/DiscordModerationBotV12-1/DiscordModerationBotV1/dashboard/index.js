// dashboard/index.js
const express = require('express');
const session = require('express-session');
const { OAuth2Client } = require('google-auth-library');
const passport = require('passport');
const DiscordStrategy = require('passport-discord').Strategy;
const path = require('path');
const fs = require('fs').promises;

const app = express();
const PORT = 3001;

// Bot Data Paths
const DATA_DIR = '../bot_data';
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');
const MODERATION_FILE = path.join(DATA_DIR, 'moderation.json');

// Discord OAuth2 Setup
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID || 'YOUR_BOT_CLIENT_ID';
const DISCORD_CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET || 'YOUR_BOT_CLIENT_SECRET';
const CALLBACK_URL = 'http://localhost:3001/auth/discord/callback';

passport.use(new DiscordStrategy({
    clientID: DISCORD_CLIENT_ID,
    clientSecret: DISCORD_CLIENT_SECRET,
    callbackURL: CALLBACK_URL,
    scope: ['identify', 'email', 'guilds']
}, (accessToken, refreshToken, profile, done) => {
    // Only allow your Discord ID
    if (profile.id !== '1110477615715864577') {
        return done(new Error('Unauthorized'), null);
    }
    return done(null, profile);
}));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj, done) => done(null, obj));

app.use(session({
    secret: 'your-super-secret-key-here',
    resave: false,
    saveUninitialized: false
}));

app.use(passport.initialize());
app.use(passport.session());

app.use(express.static('public'));
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Check Auth Middleware
function ensureAuthenticated(req, res, next) {
    if (req.isAuthenticated()) return next();
    res.redirect('/login');
}

// Routes
app.get('/', (req, res) => {
    res.render('index', { user: req.user });
});

app.get('/login', (req, res) => {
    res.render('login');
});

app.get('/auth/discord',
    passport.authenticate('discord'));

app.get('/auth/discord/callback',
    passport.authenticate('discord', { failureRedirect: '/login' }),
    (req, res) => {
        res.redirect('/');
    });

app.get('/logout', (req, res) => {
    req.logout(() => {
        res.redirect('/login');
    });
});

// API: Bot Status
app.get('/api/status', async (req, res) => {
    const client = req.app.get('botClient');
    const memory = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
    res.json({
        uptime: process.uptime(),
        ping: client.ws.ping,
        servers: client.guilds.cache.size,
        memory: `${memory} MB`
    });
});

// API: User Search
app.get('/api/user/:id', async (req, res) => {
    const userId = req.params.id;
    try {
        const data = await fs.readFile(MESSAGES_FILE, 'utf8');
        const messages = JSON.parse(data);
        const userData = messages[Object.keys(messages)[0]]?.[userId] || {};
        res.json(userData);
    } catch (err) {
        res.json({});
    }
});

// API: Mod Logs
app.get('/api/modlogs/:id', async (req, res) => {
    try {
        const data = await fs.readFile(MODERATION_FILE, 'utf8');
        const logs = JSON.parse(data);
        const userId = req.params.id;
        const userLogs = logs[Object.keys(logs)[0]]?.[userId] || [];
        res.json(userLogs);
    } catch (err) {
        res.json([]);
    }
});

app.listen(PORT, () => {
    console.log(`🌐 Dashboard running at http://localhost:${PORT}`);
});

module.exports = app;