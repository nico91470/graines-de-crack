# Graines de Crack 🌱

Petite application web pour téléphone : des programmes de travail individuel pour jeunes footballeurs, à faire seul en dehors des entraînements du club.

## Fonctionnement

- Le joueur choisit son poste (et éventuellement son prénom).
- Il suit un programme de 4 semaines, avec 3 séances par semaine (A, B, C) et une consigne de progression chaque semaine.
- Il coche les séances faites et note chaque semaine son résultat à un test chiffré pour suivre ses progrès.
- **Aucune donnée ne quitte le téléphone** : la progression est enregistrée dans le stockage local du navigateur (`localStorage`). Aucun compte, aucun serveur, aucune donnée personnelle dans ce dépôt.

## Organisation

```
index.html            page unique
style.css             mise en forme (mobile d'abord)
app.js                logique de l'application
programmes/
  index.json          liste des postes proposés
  gardien.json        un fichier par poste
  defenseur.json
  milieu.json
  attaquant.json
```

## Ajouter ou modifier un programme

1. Copier un fichier existant de `programmes/`, par exemple `gardien.json`, et le modifier.
2. Ajouter une ligne dans `programmes/index.json` :
   `{ "id": "lateral", "nom": "Latéral", "icone": "🏃", "fichier": "lateral.json" }`
3. Le champ `id` du fichier doit être identique à celui de `index.json`.

Structure d'un programme :

| Champ | Contenu |
|---|---|
| `description`, `materiel`, `conseils` | textes affichés au joueur |
| `test` | `nom`, `description`, `unite`, `meilleur` (`"haut"` ou `"bas"` selon que le meilleur résultat est le plus grand ou le plus petit) |
| `seances` | liste des séances (`id`, `titre`, `objectif`, `exercices` : `nom`, `dosage`, `description`) |
| `semaines` | `numero`, `focus`, `consigne`, avec la même liste de séances chaque semaine |

Les séances déjà cochées sont mémorisées sous la forme `semaine-idSeance` (par exemple `2-B`). Si vous renommez l'`id` d'une séance, les cases déjà cochées pour cette séance seront perdues.

## Tester en local

La page charge des fichiers JSON : il faut donc la servir par un petit serveur web, et non l'ouvrir en double-cliquant.

```
cd "C:\Projets\Graines de Crack"
python -m http.server 8000
```

Ouvrir ensuite http://localhost:8000.

## Principes des programmes

- Séances courtes (environ 20 min), 3 fois par semaine, avec un jour de repos entre deux séances
- Priorité à la coordination, aux appuis et à la technique ; pas de musculation avec charges à cet âge
- Un test chiffré par poste pour mesurer la progression
