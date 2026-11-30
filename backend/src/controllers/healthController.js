exports.health = (req, res) => {
  res.status(200).json({ message: 'API opérationnelle' });
};
