# Trouvé / Perdu

Application web de petites annonces d'objets perdus ou trouvés sur un campus.
Un étudiant peut publier une annonce, la rechercher, la corriger tant qu'elle est active,
déclarer l'objet restitué, puis supprimer l'annonce.

Stack : Node.js + Express (API), MongoDB + Mongoose (base de données), HTML/CSS/JavaScript
avec Axios (interface). L'authentification, les photos et le déploiement sont hors périmètre.
Toutes les données utilisées sont fictives.

> Principe : toutes les règles métier sont vérifiées par l'API. L'interface ne fait que
> faciliter la saisie.

## Structure

```
trouve-perdu/
├── backend/
│   ├── src/
│   │   ├── app.js               # configuration Express et routes
│   │   ├── server.js            # connexion MongoDB + démarrage du serveur
│   │   ├── constants.js         # listes de valeurs autorisées
│   │   ├── config/db.js         # connexion Mongoose
│   │   ├── models/Item.js       # modèle d'une annonce
│   │   ├── validators/          # règles métier (RM01 à RM08)
│   │   ├── controllers/         # logique des routes
│   │   ├── routes/items.js      # routes /api/items
│   │   ├── middleware/          # erreurs et routes inconnues
│   │   └── utils/asyncHandler.js
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── .gitignore
└── README.md
```

## Prérequis

- Node.js 18 ou plus récent
- MongoDB 6 ou plus récent (local ou MongoDB Atlas)
- Git

## Installation

```bash
cd backend
npm install
cp .env.example .env
```

## Variables d'environnement

Fichier `backend/.env` (non versionné) :

| Variable    | Rôle                              | Exemple                                   |
|-------------|-----------------------------------|-------------------------------------------|
| `PORT`      | Port d'écoute de l'API            | `3000`                                    |
| `MONGO_URI` | Adresse de la base MongoDB        | `mongodb://localhost:27017/trouve-perdu`  |

## Préparation de la base

Avec Docker, MongoDB peut être lancé ainsi :

```bash
docker run -d --name mongo-trouve-perdu -p 27017:27017 mongo:7
```

La base `trouve-perdu` est créée automatiquement au premier enregistrement.

## Lancement

```bash
cd backend
npm run dev      # rechargement automatique (ou : npm start)
```

Ouvrir ensuite `http://localhost:3000` dans le navigateur. Le backend sert aussi l'interface
du dossier `frontend/`. L'API répond sur `http://localhost:3000/api`.

## Routes de l'API

| Méthode | Route                    | Rôle                                         | Succès |
|---------|--------------------------|----------------------------------------------|--------|
| GET     | `/api/health`            | Vérifier que le serveur répond               | 200    |
| POST    | `/api/items`             | Publier une annonce                          | 201    |
| GET     | `/api/items`             | Lister, avec `type`, `category`, `status`, `search` | 200 |
| PATCH   | `/api/items/:id`         | Modifier une annonce active                  | 200    |
| PATCH   | `/api/items/:id/return`  | Déclarer la restitution                      | 200    |
| DELETE  | `/api/items/:id`         | Supprimer une annonce restituée              | 204    |

Codes d'erreur utilisés : 400 (donnée, filtre, identifiant ou champ mal formé),
404 (annonce inexistante), 409 (action impossible dans l'état actuel), 500 (erreur serveur).

## Règles métier appliquées côté serveur

| Réf.  | Règle |
|-------|-------|
| RM01  | Espaces retirés en début et fin de texte avant contrôle des longueurs |
| RM02  | Date réelle (2026-02-31 refusé) et non future, selon la date locale du serveur |
| RM03  | Statut, `createdAt` et `returnedAt` fixés par le serveur à la création |
| RM04  | Seule une annonce active est modifiable ; le `type` ne change jamais |
| RM05  | Restituer passe le statut à `restitue` et enregistre la date du serveur |
| RM06  | La restitution est irréversible |
| RM07  | Seule une annonce restituée peut être supprimée |
| RM08  | Recherche sur le titre, insensible à la casse ; filtres cumulés (ET logique) |

Toute clé inconnue ou interdite dans le corps d'une création ou d'une modification
entraîne un 400.

## Tests

Tests rapides avec curl :

```bash
curl -i http://localhost:3000/api/health
curl -i -X POST http://localhost:3000/api/items \
  -H "Content-Type: application/json" \
  -d '{"title":"Clé bleue","description":"Trouvée près de la bibliothèque","type":"trouve","category":"cle","location":"Bibliothèque","eventDate":"2026-11-20"}'
curl -i -X DELETE http://localhost:3000/api/items/ID_ICI
```

### Recette (15 scénarios)

Rejouer chaque scénario avant le rendu et noter le résultat obtenu.

| N° | Test | Résultat attendu | Résultat obtenu |
|----|------|------------------|-----------------|
| 1  | Créer une annonce valide | 201, statut actif | |
| 2  | Créer une annonce dont le titre n'est fait que d'espaces | 400 | |
| 3  | Créer une annonce avec une date invalide ou future | 400 | |
| 4  | Imposer un statut à la création | 400 | |
| 5  | Combiner recherche et filtres | Chaque résultat respecte tous les critères | |
| 6  | Modifier le lieu d'une annonce active | 200, valeur enregistrée | |
| 7  | Modifier le type d'une annonce | 400 | |
| 8  | Supprimer une annonce active | 409 | |
| 9  | Déclarer une restitution | 200, date enregistrée | |
| 10 | Déclarer une deuxième restitution | 409 | |
| 11 | Modifier une annonce restituée | 409 | |
| 12 | Supprimer une annonce restituée | 204 | |
| 13 | Interroger un identifiant valide mais inexistant | 404 | |
| 14 | Interroger un identifiant mal formé | 400 | |
| 15 | Redémarrer le backend | Les données sont conservées | |

## Auteur

Projet réalisé dans le cadre du cahier des charges « Trouvé / Perdu ».
