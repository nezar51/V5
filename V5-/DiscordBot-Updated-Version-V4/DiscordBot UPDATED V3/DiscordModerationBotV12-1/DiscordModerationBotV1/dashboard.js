
const express = require('express');
const path = require('path');

const app = express();

// Set view engine and views directory
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Serve static files
app.use(express.static(path.join(__dirname, 'dashboard/public')));

// Basic route
app.get('/', (req, res) => {
    res.render('index', { 
        title: 'Discord Bot Dashboard',
        botStatus: 'Online' 
    });
});

// Health check route
app.get('/health', (req, res) => {
    res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`📊 Dashboard running on port ${PORT}`);
});

module.exports = app;
