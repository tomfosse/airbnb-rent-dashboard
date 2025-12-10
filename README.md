# Rent manager

Dashboard de gestion des arrivées et des rotations pour les hôtes Airbnb.

Rent manager répond à une seule question chaque matin : **quels logements seront prêts à temps, et sur lesquels faut-il agir maintenant ?** Chaque arrivée est reliée à ses étapes de préparation (ménage, contrôle, accès voyageur), à leurs responsables et aux incidents ouverts. Quand quelque chose bloque, l’interface montre la cause et la prochaine action.

Démo en ligne : [rent-manager.freelance.tomfosse.com](https://rent-manager.freelance.tomfosse.com)

## Fonctionnalités

| Écran                             | Ce qu’on y fait                                                                                                                                                                                                                  |
| --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Tableau de bord**               | Écran de synthèse : activité Airbnb à valider, versements du mois, équipe heure par heure, interventions à attribuer, arrivées des prochaines 24 h avec filtres, mes interventions et départs.                                   |
| **Annonces**                      | Une carte par logement avec sa photo, triée par occupation sur les sept prochaines nuits : nuits réservées, voyageur présent, prochaine arrivée et état de la préparation.                                                       |
| **Fiche d’une annonce**           | Tout ce qu’il faut savoir sur un logement : photo, capacité, occupation et versements du mois, séjours à venir et terminés, accès, wifi, préparation type, équipe, incidents ouverts et activité Airbnb.                         |
| **Fiche de rotation**             | Départ précédent, arrivée, heure limite et marge. Chronologie de la préparation, étapes avec responsable, créneau et échéance, incidents et historique horodaté.                                                                 |
| **Affecter une intervention**     | Choix de l’intervenant, du créneau et de l’échéance dans le fuseau du logement, avec un avertissement si la personne a déjà une mission sur le même créneau.                                                                     |
| **Mes interventions**             | Vue des prestataires, pensée pour le téléphone : la prochaine mission en haut avec ses actions (accepter, refuser, terminer, signaler un incident). Les gestionnaires y accèdent depuis la colonne de droite du tableau de bord. |
| **Simuler une arrivée anticipée** | Marge avant et après, étapes qui provoquent le dépassement. L’horaire de la réservation ne change qu’après une confirmation explicite.                                                                                           |
| **Planning**                      | Sept jours, une ligne par logement : séjours au nom du voyageur, nuits réservées, état de chaque préparation, rotations courtes et créneaux qui se chevauchent.                                                                  |

## Règles de préparation

Le statut d’une rotation est recalculé à chaque changement et les règles sont évaluées dans cet ordre :

1. **Prêt** : toutes les étapes obligatoires sont terminées et aucun incident bloquant n’est ouvert.
2. **À risque** : un incident bloquant est ouvert, une étape obligatoire a dépassé son échéance, ou la fin estimée de la préparation dépasse l’heure limite.
3. **À organiser** : une étape obligatoire attend un responsable, un créneau ou une confirmation.
4. **Planifié** : tout le reste est confirmé et tient avant l’heure limite.

L’heure limite correspond à l’heure d’arrivée moins 30 minutes. La fin estimée enchaîne les étapes dans leur ordre : un ménage qui déborde décale le contrôle qui le suit. Si une étape obligatoire n’a pas de créneau, la marge est affichée comme inconnue.

Le code se trouve dans `src/domain/readiness.ts` et `src/domain/schedule.ts`.

## Comptes et rôles

Chaque personne se connecte avec son email et son mot de passe. Les droits sont vérifiés par l’API à chaque action, pas seulement dans l’interface.

| Rôle            | Ce qu’il peut faire                                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Hôte**        | Toutes les actions sur les logements qu’il gère : affecter, simuler une arrivée, annuler, clôturer un incident.        |
| **Co-hôte**     | Les mêmes actions, limitées aux logements qui lui sont attribués.                                                      |
| **Prestataire** | Accepter, refuser ou terminer ses propres missions, et signaler un incident sur une rotation où il a une intervention. |

Un compte se crée en ligne de commande, avec un mot de passe temporaire affiché une seule fois :

```bash
npm run user:create -- --email claire@exemple.fr --name "Claire Dumas" --role host
npm run user:create -- --email ines@exemple.fr --name "Inès Morel" --role cleaner
npm run user:create -- --email hugo@exemple.fr --name "Hugo Lemaire" --role cohost --listings studio-canal,appartement-halles
```

## Airbnb

L’API Airbnb est réservée aux plateformes partenaires. Les identifiants fournis par Airbnb se renseignent dans `.env` :

| Variable                | Rôle                                                     |
| ----------------------- | -------------------------------------------------------- |
| `AIRBNB_CLIENT_ID`      | Identifiant de l’application partenaire                  |
| `AIRBNB_CLIENT_SECRET`  | Secret associé, à ne jamais exposer côté navigateur      |
| `AIRBNB_REDIRECT_URI`   | URL de retour après l’autorisation de l’hôte             |
| `AIRBNB_WEBHOOK_SECRET` | Vérification de la signature des notifications entrantes |
| `AIRBNB_API_BASE_URL`   | URL de l’API, à changer pour l’environnement de test     |

`GET /api/airbnb/status` indique si ces identifiants sont configurés et la date de la dernière synchronisation.

Côté métier :

- Chaque annonce porte son identifiant Airbnb, sa photo et son prix par nuit, chaque réservation son code de confirmation.
- Le flux d’activité reprend les événements envoyés par Airbnb : nouvelles réservations, modifications, annulations, messages des voyageurs et versements.
- Les versements sont estimés à partir des nuits et du prix, moins les frais d’hôte de 3 %. Un séjour est considéré comme versé 24 h après l’arrivée.
- Les réservations et messages reçus restent en attente jusqu’à la synchronisation (`airbnb/sync`), qui les intègre et met à jour l’heure affichée en haut du tableau de bord.

Le code se trouve dans `src/domain/airbnb.ts` et `src/pages/control/`.

## Lancer le projet

Node.js 22 et une base PostgreSQL 16 sont nécessaires. Pour une base locale :

```bash
docker run -d --name rent-manager-db -p 5432:5432 -e POSTGRES_USER=rent_manager -e POSTGRES_PASSWORD=change-me -e POSTGRES_DB=rent_manager postgres:16-alpine
```

Puis, dans `.env`, `DATABASE_URL=postgres://rent_manager:change-me@localhost:5432/rent_manager` et un `SESSION_SECRET` d’au moins 32 caractères (`openssl rand -base64 48`).

```bash
npm install
cp .env.example .env
npm run dev:api
npm run dev
```

L’API applique les migrations au démarrage. Vite redirige `/api` vers `http://localhost:3001`.

| Script                | Rôle                                                                |
| --------------------- | ------------------------------------------------------------------- |
| `npm run dev`         | Serveur de développement Vite                                       |
| `npm run dev:api`     | API Fastify avec rechargement automatique                           |
| `npm run build`       | Vérification TypeScript, build de l’interface et bundle de l’API    |
| `npm run start:api`   | API compilée (`build/index.js`)                                     |
| `npm run user:create` | Création d’un compte avec mot de passe temporaire                   |
| `npm test`            | Tests Vitest des règles métier, du reducer, du stockage et de l’API |
| `npm run lint`        | ESLint                                                              |
| `npm run format`      | Prettier                                                            |

## Configuration

| Variable            | Valeur par défaut | Rôle                                                                   |
| ------------------- | ----------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL`      |                   | Connexion PostgreSQL                                                   |
| `SESSION_SECRET`    |                   | Signature du cookie de session, 32 caractères minimum                  |
| `SESSION_TTL_DAYS`  | `30`              | Durée d’une session                                                    |
| `APP_URL`           |                   | Adresse publique de l’application                                      |
| `PORT`              | `3001`            | Port de l’API                                                          |
| `RENT_MANAGER_MODE` | `accounts`        | `accounts` pour la connexion par compte, `demo` pour une démo publique |
| `RELAIS_PORT`       | `8080`            | Port exposé par Docker Compose                                         |

En mode `demo`, l’API sert un espace en lecture seule sans connexion : le sélecteur « Vue de » permet de passer d’une personne à l’autre et les changements restent dans le navigateur de chaque visiteur.

## API

| Route                    | Rôle                                                                  |
| ------------------------ | --------------------------------------------------------------------- |
| `GET /api/health`        | État du service                                                       |
| `GET /api/session`       | Mode du serveur et personne connectée                                 |
| `POST /api/session`      | Connexion par email et mot de passe                                   |
| `DELETE /api/session`    | Déconnexion                                                           |
| `GET /api/state`         | Espace de travail visible par la personne connectée                   |
| `POST /api/actions`      | Une action du reducer, vérifiée puis enregistrée dans une transaction |
| `GET /api/airbnb/status` | Configuration Airbnb et dernière synchronisation                      |

Le serveur réutilise le reducer de l’interface : il charge l’état, applique l’action, puis n’écrit en base que les lignes modifiées. Les écritures passent par un verrou Postgres pour qu’aucune action ne s’appuie sur un état périmé.

## Déploiement avec Docker

`compose.yaml` lance trois services :

| Service | Image                                     | Rôle                                                          |
| ------- | ----------------------------------------- | ------------------------------------------------------------- |
| `db`    | `postgres:16-alpine`                      | Base de données, volume `db-data`                             |
| `api`   | Node 22, dépendances de production seules | API Fastify, migrations au démarrage, utilisateur non root    |
| `web`   | `nginx-unprivileged`                      | Interface, proxy vers `/api`, en-têtes de sécurité, port 8080 |

```bash
cp .env.example .env
docker compose up -d --build
docker compose exec api node build/create-user.js --email claire@exemple.fr --name "Claire Dumas"
```

L’application est alors disponible sur `http://localhost:8080`. Les conteneurs `api` et `web` tournent en lecture seule, sans capacités Linux, avec un healthcheck.

Sauvegarde et restauration de la base :

```bash
docker compose exec db pg_dump -U rent_manager rent_manager | gzip > rent-manager.sql.gz
gunzip -c rent-manager.sql.gz | docker compose exec -T db psql -U rent_manager rent_manager
```

## Organisation du code

```
server/
  migrations/  schéma PostgreSQL
  cli/         création de comptes
  app.ts       routes Fastify
  repository.ts  lecture et écriture de l’espace de travail
  permissions.ts droits par rôle et par logement
src/
  domain/      types, règles de préparation, marge, conflits, simulation
  store/       reducer partagé avec l’API, client HTTP, contexte React
  lib/         formatage des heures dans le fuseau du logement
  components/  shell, badges de statut, modales, messages
  pages/       un dossier par écran
```

## Choix techniques

- React 19, TypeScript et Vite côté interface, Fastify, PostgreSQL et zod côté API.
- Un seul reducer pour l’interface et le serveur : l’interface applique l’action tout de suite, puis remplace son état par celui renvoyé par l’API, ou revient en arrière en cas de refus.
- Mots de passe hachés avec scrypt, session dans un cookie signé `httpOnly`, chaque action validée par un schéma zod puis par les droits du rôle.
- Toutes les heures sont stockées en ISO 8601 et affichées dans le fuseau du logement avec `Intl.DateTimeFormat`.
- Chaque statut combine une couleur, une icône et un libellé en toutes lettres. Les modales gardent le focus et se ferment avec Échap.
- Les tests de l’API tournent sur PGlite, un Postgres en mémoire, sans base à installer.
