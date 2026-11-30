const { TYPES, CATEGORIES } = require('../constants');

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const OBJECT_ID_RE = /^[a-fA-F0-9]{24}$/;
const MAX_SEARCH_LENGTH = 100;

const CREATE_FIELDS = ['title', 'description', 'type', 'category', 'location', 'eventDate'];
const EDITABLE_FIELDS = ['title', 'description', 'category', 'location', 'eventDate'];
const TEXT_RULES = {
  title: { min: 3, max: 100 },
  description: { min: 10, max: 500 },
  location: { min: 3, max: 100 },
};

const fail = (error) => ({ error });
const ok = (value) => ({ value });
const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const unknownKeys = (body, allowed) => Object.keys(body).filter((k) => !allowed.includes(k));

function isValidId(id) {
  return OBJECT_ID_RE.test(id);
}

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Texte : RM01 (espaces retirés avant contrôle des longueurs)
function cleanText(value, min, max, label) {
  if (typeof value !== 'string') return fail(`${label} doit être un texte`);
  const text = value.trim();
  if (text.length < min || text.length > max) {
    return fail(`${label} doit contenir entre ${min} et ${max} caractères`);
  }
  return ok(text);
}

function checkEnum(value, allowed, label) {
  if (typeof value !== 'string' || !allowed.includes(value)) return fail(`${label} invalide`);
  return ok(value);
}

function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// RM02 : date réelle au calendrier et non future (date locale du serveur)
function parseEventDate(value) {
  if (typeof value !== 'string' || !DATE_RE.test(value)) {
    return fail('eventDate doit être au format AAAA-MM-JJ');
  }
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    return fail("eventDate n'existe pas dans le calendrier");
  }
  if (value > todayLocal()) return fail('eventDate ne peut pas être dans le futur');
  return ok(date);
}

function validateField(key, value) {
  switch (key) {
    case 'title':
    case 'description':
    case 'location':
      return cleanText(value, TEXT_RULES[key].min, TEXT_RULES[key].max, key);
    case 'type':
      return checkEnum(value, TYPES, 'type');
    case 'category':
      return checkEnum(value, CATEGORIES, 'category');
    case 'eventDate':
      return parseEventDate(value);
    default:
      return fail(`Champ inconnu : ${key}`);
  }
}

// Création : tous les champs client sont obligatoires, aucun champ serveur accepté (RM03)
function validateCreate(body) {
  if (!isPlainObject(body)) return fail('Corps de requête invalide');
  const unknown = unknownKeys(body, CREATE_FIELDS);
  if (unknown.length) return fail(`Champs non autorisés : ${unknown.join(', ')}`);

  const data = {};
  for (const key of CREATE_FIELDS) {
    if (body[key] === undefined) return fail(`Champ obligatoire manquant : ${key}`);
    const result = validateField(key, body[key]);
    if (result.error) return result;
    data[key] = result.value;
  }
  return ok(data);
}

// Modification : refuse toute clé non modifiable (dont le type, RM04)
function checkEditableKeys(body) {
  if (!isPlainObject(body)) return fail('Corps de requête invalide');
  const forbidden = unknownKeys(body, EDITABLE_FIELDS);
  if (forbidden.length) return fail(`Champs non modifiables : ${forbidden.join(', ')}`);
  return ok(body);
}

// Modification partielle : seuls les champs envoyés sont validés et mis à jour
function buildUpdate(body) {
  const data = {};
  for (const key of EDITABLE_FIELDS) {
    if (body[key] === undefined) continue;
    const result = validateField(key, body[key]);
    if (result.error) return result;
    data[key] = result.value;
  }
  return ok(data);
}

// Filtres de liste : RM08 (recherche sur le titre, insensible à la casse, ET logique)
function validateFilters(query) {
  const filter = {};
  const { type, category, status, search } = query;

  if (type !== undefined) {
    const result = checkEnum(type, TYPES, 'Filtre type');
    if (result.error) return result;
    filter.type = type;
  }
  if (category !== undefined) {
    const result = checkEnum(category, CATEGORIES, 'Filtre category');
    if (result.error) return result;
    filter.category = category;
  }
  if (status !== undefined) {
    const result = checkEnum(status, ['actif', 'restitue'], 'Filtre status');
    if (result.error) return result;
    filter.status = status;
  }
  if (search !== undefined) {
    if (typeof search !== 'string') return fail('Filtre search invalide');
    const text = search.trim();
    if (text.length > MAX_SEARCH_LENGTH) return fail('Filtre search trop long');
    if (text) filter.title = { $regex: escapeRegex(text), $options: 'i' };
  }
  return ok(filter);
}

module.exports = {
  isValidId,
  validateCreate,
  checkEditableKeys,
  buildUpdate,
  validateFilters,
};
