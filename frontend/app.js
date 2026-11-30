const API_URL = 'http://localhost:3000/api';
const api = axios.create({ baseURL: API_URL });

const CATEGORY_LABELS = {
  electronique: 'Électronique',
  document: 'Document',
  vetement: 'Vêtement',
  cle: 'Clé',
  autre: 'Autre',
};
const TYPE_LABELS = { perdu: 'Perdu', trouve: 'Trouvé' };
const STATUS_LABELS = { actif: 'Active', restitue: 'Restituée' };

const $ = (id) => document.getElementById(id);
const dom = {
  form: $('item-form'),
  formTitle: $('form-title'),
  formError: $('form-error'),
  submitBtn: $('submit-btn'),
  cancelBtn: $('cancel-btn'),
  type: $('field-type'),
  title: $('field-title'),
  description: $('field-description'),
  category: $('field-category'),
  location: $('field-location'),
  eventDate: $('field-date'),
  filterType: $('filter-type'),
  filterCategory: $('filter-category'),
  filterStatus: $('filter-status'),
  filterSearch: $('filter-search'),
  resetBtn: $('reset-filters'),
  listError: $('list-error'),
  count: $('count'),
  list: $('items-list'),
};

let editingId = null;

const getId = (item) => item._id ?? item.id;

function errorMessage(error) {
  return error.response?.data?.message ||
    "Erreur de connexion au serveur. Vérifiez qu'il est bien lancé.";
}

function showMessage(el, text) {
  el.textContent = text;
  el.hidden = false;
}

function hideMessage(el) {
  el.textContent = '';
  el.hidden = true;
}

function todayLocal() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// eventDate est stockée à minuit UTC : on l'affiche en UTC pour éviter tout décalage
function formatEventDate(iso) {
  return new Date(iso).toLocaleDateString('fr-FR', { timeZone: 'UTC' });
}

function makeEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function buildCard(item) {
  const id = getId(item);
  const card = makeEl('li', `item item-${item.type} item-${item.status}`);

  const head = makeEl('div', 'item-head');
  head.append(
    makeEl('span', `badge badge-${item.type}`, TYPE_LABELS[item.type]),
    makeEl('span', 'status', STATUS_LABELS[item.status])
  );

  card.append(
    head,
    makeEl('h3', 'item-title', item.title),
    makeEl('p', 'item-desc', item.description),
    makeEl('p', 'item-meta', `${CATEGORY_LABELS[item.category]} · ${item.location} · ${formatEventDate(item.eventDate)}`)
  );

  if (item.status === 'restitue' && item.returnedAt) {
    card.append(makeEl('p', 'item-meta', `Restituée le ${new Date(item.returnedAt).toLocaleString('fr-FR')}`));
  }

  const actions = makeEl('div', 'item-actions');
  if (item.status === 'actif') {
    const editBtn = makeEl('button', 'btn', 'Modifier');
    editBtn.addEventListener('click', () => startEdit(item));

    const returnBtn = makeEl('button', 'btn btn-success', 'Déclarer restitué');
    returnBtn.addEventListener('click', () => markReturned(id));

    actions.append(editBtn, returnBtn);
  } else {
    const deleteBtn = makeEl('button', 'btn btn-danger', 'Supprimer');
    deleteBtn.addEventListener('click', () => deleteItem(id));
    actions.append(deleteBtn);
  }
  card.append(actions);

  return card;
}

function renderList(items) {
  dom.list.replaceChildren();
  dom.count.textContent = `${items.length} annonce(s)`;

  if (items.length === 0) {
    dom.list.append(makeEl('li', 'empty', 'Aucune annonce ne correspond à ces critères.'));
    return;
  }
  items.forEach((item) => dom.list.append(buildCard(item)));
}

async function loadItems() {
  hideMessage(dom.listError);

  const params = {};
  if (dom.filterType.value) params.type = dom.filterType.value;
  if (dom.filterCategory.value) params.category = dom.filterCategory.value;
  if (dom.filterStatus.value) params.status = dom.filterStatus.value;
  const search = dom.filterSearch.value.trim();
  if (search) params.search = search;

  try {
    const { data } = await api.get('/items', { params });
    renderList(data);
  } catch (error) {
    showMessage(dom.listError, errorMessage(error));
  }
}

function readForm() {
  const payload = {
    title: dom.title.value,
    description: dom.description.value,
    category: dom.category.value,
    location: dom.location.value,
    eventDate: dom.eventDate.value,
  };
  // Le type ne peut pas changer après la publication (RM04)
  if (editingId === null) payload.type = dom.type.value;
  return payload;
}

function resetForm() {
  dom.form.reset();
  editingId = null;
  dom.type.disabled = false;
  dom.formTitle.textContent = 'Publier une annonce';
  dom.submitBtn.textContent = 'Publier';
  dom.cancelBtn.hidden = true;
  hideMessage(dom.formError);
}

function startEdit(item) {
  editingId = getId(item);
  dom.type.value = item.type;
  dom.type.disabled = true;
  dom.title.value = item.title;
  dom.description.value = item.description;
  dom.category.value = item.category;
  dom.location.value = item.location;
  dom.eventDate.value = item.eventDate.slice(0, 10);

  dom.formTitle.textContent = "Modifier l'annonce";
  dom.submitBtn.textContent = 'Enregistrer';
  dom.cancelBtn.hidden = false;
  hideMessage(dom.formError);
  dom.form.scrollIntoView({ behavior: 'smooth' });
}

async function markReturned(id) {
  hideMessage(dom.listError);
  try {
    await api.patch(`/items/${id}/return`);
    await loadItems();
  } catch (error) {
    showMessage(dom.listError, errorMessage(error));
  }
}

async function deleteItem(id) {
  if (!window.confirm('Supprimer définitivement cette annonce ?')) return;
  hideMessage(dom.listError);
  try {
    await api.delete(`/items/${id}`);
    if (editingId === id) resetForm();
    await loadItems();
  } catch (error) {
    showMessage(dom.listError, errorMessage(error));
  }
}

dom.form.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideMessage(dom.formError);
  const payload = readForm();
  try {
    if (editingId !== null) {
      await api.patch(`/items/${editingId}`, payload);
    } else {
      await api.post('/items', payload);
    }
    resetForm();
    await loadItems();
  } catch (error) {
    showMessage(dom.formError, errorMessage(error));
  }
});

dom.cancelBtn.addEventListener('click', resetForm);

[dom.filterType, dom.filterCategory, dom.filterStatus].forEach((el) =>
  el.addEventListener('change', loadItems)
);

let searchTimer = null;
dom.filterSearch.addEventListener('input', () => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(loadItems, 300);
});

dom.resetBtn.addEventListener('click', () => {
  dom.filterType.value = '';
  dom.filterCategory.value = '';
  dom.filterStatus.value = '';
  dom.filterSearch.value = '';
  loadItems();
});

dom.eventDate.max = todayLocal();
loadItems();
