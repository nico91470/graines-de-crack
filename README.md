# Graines de Crack 🌱

Petite application web pour téléphone : des programmes de travail individuel pour jeunes footballeurs, à faire seul en dehors des entraînements du club.

## Fonctionnement (esprit RPG)

- Le joueur crée son personnage : nom, poste, **matériel disponible** (mur, partenaire, place pour courir, herbe, but, balle de tennis), puis une **arme** signature, qui donne un bonus d'XP sur les quêtes qui la renforcent.
- Le programme se joue en **4 chapitres** (1 par semaine), chacun avec **3 quêtes** (les séances A, B, C).
- Joueurs de champ : la quête A est propre au poste, la B (jonglage et maîtrise de balle) et la C (renforcement au poids du corps) sont communes à toute l'équipe. Le gardien a ses trois quêtes à lui.
- Les exercices s'adaptent au matériel : sans mur ni partenaire, l'appli choisit une variante faisable seul.
- Chaque quête rapporte de l'**XP** et des points de **stats** (Réflexes, Détente…). L'XP fait monter de **rang** : Recrue, Espoir, Titulaire, Crack, Légende.
- **L'épreuve du rival** : un test chiffré à refaire chaque semaine. Le rival, c'est soi-même au départ.
- Des **succès** à débloquer et un **fun fact** foot du jour, avec un axe de progression concret.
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
  exercices.json      bibliothèque de tous les exercices (avec le matériel requis)
  funfacts.json       fun facts du jour (par poste ou "tous")
```

## Ajouter ou modifier un programme

1. Copier un fichier existant de `programmes/`, par exemple `gardien.json`, et le modifier.
2. Ajouter une ligne dans `programmes/index.json` :
   `{ "id": "lateral", "nom": "Latéral", "icone": "🏃", "fichier": "lateral.json" }`
3. Le champ `id` du fichier doit être identique à celui de `index.json`.

Structure d'un programme :

| Champ | Contenu |
|---|---|
| `description`, `conseils` | textes affichés au joueur |
| `test` | `nom`, `description`, `unite`, `meilleur` (`"haut"` ou `"bas"` selon que le meilleur résultat est le plus grand ou le plus petit) |
| `seances` | liste des séances (`id`, `titre`, `objectif`) |
| `stats` | statistiques du poste (`id`, `nom`, `icone`) |
| `armes` | armes au choix (`id`, `nom`, `description`, `stat` qui reçoit le bonus) |
| `seances` | `quete` (nom de la quête), `stats` (points gagnés par stat) et `exercices` : une liste d'emplacements, chacun étant une liste d'identifiants de `exercices.json` par ordre de préférence. L'appli prend le premier faisable avec le matériel du joueur, donc la dernière variante doit toujours être faisable sans matériel. |
| `semaines` | `numero`, `chapitre`, `histoire`, `focus`, `consigne`, avec la même liste de quêtes chaque semaine |

Les rangs et les gains d'XP se règlent dans `programmes/index.json`. L'XP n'est pas stockée : elle est recalculée à partir des quêtes et des épreuves, donc modifier ces valeurs met à jour tous les joueurs.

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
