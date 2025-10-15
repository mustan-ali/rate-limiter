const express = require('express');
const app = express();

// Configurable limits
const WINDOW_SIZE_MS = 5 * 60 * 1000; // 5 minutes
const MAX_REQUESTS = 10;

// Track requests per IP
const requestCounts = {};


const rateLimiter = (req, res, next) => {
    const ip = req.ip;
    const now = Date.now();


    if (!requestCounts[ip]) {
        requestCounts[ip] = { count: 1, windowStart: now };
    } else {
        const elapsed = now - requestCounts[ip].windowStart;

        if (elapsed < WINDOW_SIZE_MS) {
            requestCounts[ip].count += 1;
        } else {
            // Reset window
            requestCounts[ip].count = 1;
            requestCounts[ip].windowStart = now;
        }
    }

    // Enforce rate limit
    if (requestCounts[ip].count > MAX_REQUESTS) {
        return res.status(429).json({ message: 'Too many requests, please try again later.' });
    }

    console.log(`IP: ${ip}, Count: ${requestCounts[ip].count}`);

    next();
};


// Periodic cleanup of old entries
setInterval(() => {
    const now = Date.now();
    for (const ip in requestCounts) {
        if (now - requestCounts[ip].windowStart > WINDOW_SIZE_MS) {
            delete requestCounts[ip];
        }
    }
}, WINDOW_SIZE_MS);


app.use(rateLimiter);


app.get('/', (req, res) => {
    res.send('Custom Rate Limiter');
});


app.listen(3000, () => {
    console.log('Server running on http://localhost:3000');
});
