function notFound(req, res) {
  res.status(404).json({ message: 'Route introuvable' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  if (err.type === 'entity.parse.failed' || err.type === 'entity.too.large') {
    return res.status(400).json({ message: 'Corps de requête mal formé' });
  }
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: 'Données invalides' });
  }

  console.error(err);
  return res.status(500).json({ message: 'Erreur interne du serveur' });
}

module.exports = { notFound, errorHandler };
