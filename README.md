# Suivi des performances académiques

Application de suivi académique avec un frontend React/Vite et une API FastAPI/SQLAlchemy.

## Authentification et rôles

- Les mots de passe sont stockés sous forme de hash Argon2id.
- La connexion crée un JWT de 30 minutes par défaut, transmis uniquement dans un cookie `HttpOnly`, `SameSite=Strict`.
- Le navigateur ne stocke pas le JWT dans `localStorage` et envoie le cookie avec les appels API.
- L'API recharge l'utilisateur depuis PostgreSQL à chaque requête protégée. Les comptes désactivés et les rôles modifiés prennent donc effet sans attendre l'expiration du jeton.
- `ADMIN` gère les utilisateurs et toutes les données; `SCOLARITE` gère les données académiques; `ETUDIANT` ne peut consulter que ses informations académiques via `/api/v1/auth/me/academic`.
- Les écrans filtrés par rôle améliorent l'interface, mais les autorisations sont toujours appliquées par l'API.
- Une note est attribuée à l'utilisateur authentifié comme auteur de saisie; le client ne peut pas choisir cet identifiant.

### Déploiement d'une version existante

La colonne `utilisateurs.mot_de_passe` reste inchangée. Aucune table ni donnée n'est supprimée ou recréée par cette évolution.

Si une valeur existante est déjà un hash Argon2id, elle est vérifiée telle quelle. Si elle est encore en clair, elle est comparée au mot de passe fourni et remplacée par un hash Argon2id uniquement après une connexion réussie. Les mots de passe invalides ne modifient pas les comptes. La migration est progressive, au premier login de chaque compte.

Sauvegarder la base avant le déploiement. Garder la colonne `mot_de_passe` assez large pour le hash (la longueur actuelle de 255 caractères convient).

## Configuration backend

Depuis `backend`, créer un environnement Python et installer les dépendances :

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

Créer `backend/.env` à partir de `backend/.env.example` sans écraser un `.env` existant. Renseigner les paramètres PostgreSQL. Générer une vraie clé JWT (au moins 32 octets), par exemple :

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Copier la valeur obtenue dans `JWT_SECRET_KEY`. Ne jamais publier cette clé. En production, utiliser HTTPS et définir `AUTH_COOKIE_SECURE=true`.

### Création du premier administrateur

Il n'y a pas de compte fictif ni de route publique d'inscription. Après configuration de la base existante, depuis `backend`, lancer la commande interactive une seule fois :

```powershell
python -m app.cli create-admin
```

Le mot de passe est saisi sans affichage et est haché avant insertion. La commande refuse de créer un second administrateur si un compte `ADMIN` existe déjà. Créer ensuite les comptes `SCOLARITE` et `ETUDIANT` depuis l'interface d'administration.

### Lancement

Depuis `backend` :

```powershell
uvicorn app.main:app --reload
```

L'API utilise `http://localhost:8000/api/v1`. Le navigateur et le backend doivent utiliser le même nom d'hôte (`localhost`) pour que le cookie fonctionne dans le contexte local. Éviter de mélanger `localhost` et `127.0.0.1`.

## Frontend

Depuis `frontend` :

```powershell
npm install
npm run dev
```

Ouvrir `http://localhost:5173`, puis se connecter avec un compte existant. Les étudiants sont dirigés vers « Mes informations »; les rôles de gestion accèdent aux pages autorisées pour leur rôle. Le bouton « Déconnexion » invalide le cookie côté navigateur.

## Vérifications de déploiement

- Vérifier que le secret JWT est unique, suffisamment long et conservé hors du dépôt.
- Vérifier que l'environnement de production utilise HTTPS et `AUTH_COOKIE_SECURE=true`.
- Vérifier que l'origine du frontend est autorisée par la configuration CORS FastAPI.
- Faire une sauvegarde et confirmer la longueur de la colonne `mot_de_passe` avant le déploiement.
- Pour limiter les tentatives de connexion, configurer une limitation de débit au niveau du reverse proxy ou de la passerelle API.

## Cohérence académique

- Une inscription accepte uniquement un utilisateur `ETUDIANT` existant et un parcours existant. L'unicité étudiant/parcours/année et l'unicité étudiant/évaluation des notes sont également déclarées au niveau SQL.
- Une note est acceptée seulement si l'étudiant a une inscription `EN_COURS` ou `VALIDEE` dans le parcours et le niveau de la matière évaluée. Les inscriptions `ABANDONNEE` ne permettent pas de saisir ou modifier une note.
- Les pondérations d'une même matière (et donc de son semestre) peuvent être définies progressivement, mais leur cumul ne dépasse jamais 100 %. Un total inférieur à 100 % rend le calcul provisoire.
- L'aperçu du calcul normalise les évaluations sur 20, puis applique leurs pondérations. Les notes disponibles sont renormalisées pour produire une moyenne provisoire; le calcul n'est définitif que si toutes les évaluations définies ont une note et si leurs pondérations totalisent exactement 100 %.
- La moyenne semestrielle applique les coefficients des matières du parcours/niveau/semestre de l'inscription. L'aperçu est en lecture seule : il n'écrit pas dans `resultats_academiques` et ne produit ni décision ni crédits.

### Migration SQL préparée

Le code déclare aussi des contraintes SQL pour les niveaux et semestres. `Base.metadata.create_all()` ne modifie pas les tables déjà existantes. Une migration versionnée est préparée dans `backend/migrations/versions/20261127_01_integrite_academique.up.sql`, avec son script de retrait des nouveaux checks.

La migration n'a pas été appliquée. Après sauvegarde, examiner les doublons d'inscriptions/notes, les inscriptions de comptes non étudiants, les pondérations cumulées supérieures à 100 %, les notes hors limites et les niveaux/semestres hors liste. Le script vérifie ces cas et échoue sans supprimer de données si des corrections sont nécessaires. Son application peut verrouiller brièvement les tables et nécessiter une fenêtre de maintenance selon leur taille.
