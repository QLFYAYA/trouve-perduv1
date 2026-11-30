const Item = require('../models/Item');
const {
  isValidId,
  validateCreate,
  checkEditableKeys,
  buildUpdate,
  validateFilters,
} = require('../validators/itemValidator');

const sendError = (res, status, message) => res.status(status).json({ message });

// POST /api/items : RM01, RM02, RM03
exports.createItem = async (req, res) => {
  const result = validateCreate(req.body);
  if (result.error) return sendError(res, 400, result.error);

  // Le serveur fixe lui-même status (actif), createdAt et returnedAt (null)
  const item = await Item.create(result.value);
  res.status(201).json(item);
};

// GET /api/items : filtres, recherche, tri du plus récent au plus ancien
exports.listItems = async (req, res) => {
  const result = validateFilters(req.query);
  if (result.error) return sendError(res, 400, result.error);

  const items = await Item.find(result.value).sort({ createdAt: -1, _id: -1 });
  res.status(200).json(items);
};

// PATCH /api/items/:id : RM04
exports.updateItem = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return sendError(res, 400, 'Identifiant invalide');

  const keys = checkEditableKeys(req.body);
  if (keys.error) return sendError(res, 400, keys.error);

  const item = await Item.findById(id);
  if (!item) return sendError(res, 404, 'Annonce introuvable');
  if (item.status !== 'actif') {
    return sendError(res, 409, 'Annonce déjà restituée, modification impossible');
  }

  const update = buildUpdate(req.body);
  if (update.error) return sendError(res, 400, update.error);

  item.set(update.value);
  await item.save();
  res.status(200).json(item);
};

// PATCH /api/items/:id/return : RM05, RM06 (mise à jour atomique)
exports.returnItem = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return sendError(res, 400, 'Identifiant invalide');

  const updated = await Item.findOneAndUpdate(
    { _id: id, status: 'actif' },
    { $set: { status: 'restitue', returnedAt: new Date() } },
    { new: true }
  );
  if (updated) return res.status(200).json(updated);

  const exists = await Item.exists({ _id: id });
  if (!exists) return sendError(res, 404, 'Annonce introuvable');
  return sendError(res, 409, 'Objet déjà restitué');
};

// DELETE /api/items/:id : RM07 (suppression atomique, seulement si restitué)
exports.deleteItem = async (req, res) => {
  const { id } = req.params;
  if (!isValidId(id)) return sendError(res, 400, 'Identifiant invalide');

  const deleted = await Item.findOneAndDelete({ _id: id, status: 'restitue' });
  if (deleted) return res.status(204).send();

  const exists = await Item.exists({ _id: id });
  if (!exists) return sendError(res, 404, 'Annonce introuvable');
  return sendError(res, 409, "Restituez l'objet avant de supprimer l'annonce");
};
