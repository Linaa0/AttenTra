const express = require('express');
const protect = require('../middleware/auth');

const router = express.Router();

router.post('/', async (req,res) => {
    try {
        const { name, email, message } = req.body;
        if (!name || !email || !message)
            return res.status(400).json({ error: 'name, email, and message are required' });

         console.log(` Contact form — From: ${name} <${email}>\n${message}`);
    res.json({ message: 'Message received! We will get back to you soon.' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

module.exports = router;
