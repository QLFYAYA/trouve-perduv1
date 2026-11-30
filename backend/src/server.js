require('dotenv').config();
const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await connectDB(process.env.MONGO_URI);
    app.listen(PORT, () => console.log(`Serveur sur le port ${PORT}`));
  } catch (error) {
    console.error('Connexion à MongoDB impossible :', error.message);
    process.exit(1);
  }
})();
