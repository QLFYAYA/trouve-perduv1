const path = require('path');
const express = require('express');
const cors = require('cors');

const { health } = require('./controllers/healthController');
const itemsRoutes = require('./routes/items');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', health);
app.use('/api/items', itemsRoutes);
app.use('/api', notFound);

// Interface statique (dossier frontend/)
app.use(express.static(path.join(__dirname, '../../frontend')));

app.use(errorHandler);

module.exports = app;
