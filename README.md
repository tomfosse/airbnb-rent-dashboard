<div align="center">

# Rent manager

**Chaque matin, savoir quels logements seront prêts à temps, et lesquels demandent d’agir maintenant.**

Le tableau de bord des hôtes Airbnb et de leurs équipes de ménage : arrivées, préparations, incidents et versements au même endroit.

[![React 19](https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react&logoColor=white)](https://react.dev) [![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org) [![Fastify](https://img.shields.io/badge/Fastify-5-000000?style=flat-square&logo=fastify&logoColor=white)](https://fastify.dev) [![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169e1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org) [![Docker](https://img.shields.io/badge/Docker-Compose-2496ed?style=flat-square&logo=docker&logoColor=white)](https://docs.docker.com/compose/)

[**Voir la démo**](https://rent-manager.freelance.tomfosse.com) · [Fonctionnalités](#fonctionnalités) · [Installation](#installation) · [API](#api)

<br />

<img src="docs/screenshots/hero.jpg" alt="Tableau de bord de Rent manager sur ordinateur et vue Mes interventions sur téléphone" width="100%" />

</div>

<br />

## En bref

Un hôte qui gère dix logements jongle chaque jour avec des départs à 11 h, des arrivées à 15 h, des prestataires de ménage, des clés perdues et des voyageurs qui veulent arriver plus tôt. Rent manager relie chaque arrivée à ses étapes de préparation, à leurs responsables et aux incidents ouverts, puis calcule s’il reste assez de marge.

- **Un statut par arrivée** : Prêt, Planifié, À organiser ou À risque, recalculé à chaque changement, avec la cause en toutes lettres.
- **Une vue par rôle** : l’hôte pilote tous ses logements, le co-hôte ceux qui lui sont confiés, le prestataire voit ses missions sur son téléphone.
- **Des décisions sans surprise** : une arrivée anticipée se simule avant d’être acceptée, et chaque action reste dans l’historique avec son auteur.

## Fonctionnalités

### Tableau de bord

L’activité Airbnb à traiter, les versements du mois, l’équipe heure par heure et toutes les arrivées des prochaines 24 heures, les plus urgentes en tête.

<img src="docs/screenshots/tableau-de-bord.png" alt="Tableau de bord : activité Airbnb, versements du mois et planning de l’équipe" width="100%" />

<br />

<img src="docs/screenshots/arrivees.png" alt="Arrivées des prochaines 24 heures triées par urgence, avec la chronologie de chaque préparation" width="100%" />

### Fiche de rotation

Tout ce qui se passe entre un départ et l’arrivée suivante : heure limite, marge, points à traiter, incidents, chronologie des étapes et historique horodaté. Chaque étape s’attribue à un intervenant sur un créneau, avec une alerte si la personne est déjà prise.

<img src="docs/screenshots/rotation.png" alt="Fiche de rotation du Studio Panier, à risque à cause d’un accès bloqué" width="100%" />

### Arrivée anticipée

Un voyageur demande à arriver à 14 h 30 au lieu de 15 h ? La simulation montre la marge avant et après, et les étapes qui débordent. L’horaire de la réservation ne change qu’après confirmation.

<img src="docs/screenshots/simulation.png" alt="Simulation d’une arrivée à 14 h 30 : dépassement de 25 minutes" width="100%" />

### Planning

Sept jours, une ligne par logement : séjours au nom du voyageur, état de chaque préparation, rotations courtes et créneaux qui se chevauchent.

<img src="docs/screenshots/planning.png" alt="Planning des sept prochains jours par logement" width="100%" />

### Annonces

Chaque logement avec sa photo, son occupation sur la semaine, le voyageur présent, la prochaine arrivée et l’état de la préparation. La fiche détaillée réunit séjours, versements, accès, wifi et équipe.

<img src="docs/screenshots/annonces.jpg" alt="Liste des annonces triées par occupation" width="100%" />

<br />

<img src="docs/screenshots/annonce.jpg" alt="Fiche de l’annonce Loft Prado" width="100%" />

### Sur le téléphone

Les prestataires reçoivent leurs missions, les acceptent, les terminent et signalent un incident depuis le logement. L’hôte garde le tableau de bord dans sa poche.

<table>
  <tr>
    <td width="33%" align="center"><img src="docs/screenshots/mobile-interventions.png" alt="Mes interventions sur téléphone" /><br /><sub>Mes interventions</sub></td>
    <td width="33%" align="center"><img src="docs/screenshots/mobile-incident.png" alt="Signaler un incident sur téléphone" /><br /><sub>Signaler un incident</sub></td>
    <td width="33%" align="center"><img src="docs/screenshots/mobile-tableau.png" alt="Tableau de bord sur téléphone" /><br /><sub>Tableau de bord</sub></td>
  </tr>
</table>

## Comment le statut est calculé

Le statut d’une rotation est recalculé à chaque changement. Les règles sont évaluées dans cet ordre :

| Statut          | Condition                                                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Prêt**        | Toutes les étapes obligatoires sont terminées et aucun incident bloquant n’est ouvert.                                       |
| **À risque**    | Un incident bloquant est ouvert, une étape obligatoire a dépassé son échéance, ou la préparation finit après l’heure limite. |
| **À organiser** | Une étape obligatoire attend un responsable, un créneau ou une confirmation.                                                 |
| **Planifié**    | Tout le reste est confirmé et tient avant l’heure limite.                                                                    |

L’heure limite correspond à l’arrivée moins 30 minutes. La fin estimée enchaîne les étapes dans leur ordre : un ménage qui déborde décale le contrôle qui le suit. Si une étape obligatoire n’a pas de créneau, la marge est affichée comme inconnue.

Le code se trouve dans [`src/domain/readiness.ts`](src/domain/readiness.ts) et [`src/domain/schedule.ts`](src/domain/schedule.ts).

## Rôles

Chaque personne se connecte avec son email et son mot de passe. Les droits sont vérifiés par l’API à chaque action, pas seulement dans l’interface.

| Rôle            | Ce qu’il peut faire                                                                                                    |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- |
| **Hôte**        | Toutes les actions sur les logements qu’il gère : affecter, simuler une arrivée, annuler, clôturer un incident.        |
| **Co-hôte**     | Les mêmes actions, limitées aux logements qui lui sont attribués.                                                      |
| **Prestataire** | Accepter, refuser ou terminer ses propres missions, et signaler un incident sur une rotation où il a une intervention. |

## Airbnb

L’API Airbnb est réservée aux plateformes partenaires. Les identifiants fournis par Airbnb se renseignent dans `.env` (voir [Configuration](#configuration)) et `GET /api/airbnb/status` indique s’ils sont configurés.

- Chaque annonce porte son identifiant Airbnb, sa photo et son prix par nuit, chaque réservation son code de confirmation.
- Le flux d’activité reprend les événements envoyés par Airbnb : réservations, modifications, annulations, messages des voyageurs et versements.
- Les versements sont estimés à partir des nuits et du prix, moins les frais d’hôte de 3 %. Un séjour est considéré comme versé 24 h après l’arrivée.
- Les réservations et messages reçus restent en attente jusqu’à la synchronisation, qui les intègre et met à jour l’heure affichée en haut du tableau de bord.

## Architecture

```mermaid
flowchart LR
    browser["Navigateur<br/>React 19"] -->|"HTTPS"| web["web<br/>nginx, fichiers statiques"]
    web -->|"/api"| api["api<br/>Fastify"]
    api -->|"SQL"| db[("db<br/>PostgreSQL 16")]
```

L’interface et l’API partagent le même reducer. L’interface applique l’action tout de suite, l’API la vérifie (schéma zod, puis droits du rôle), l’applique à l’état chargé depuis Postgres et n’écrit que les lignes modifiées, dans une transaction protégée par un verrou. L’interface remplace ensuite son état par celui renvoyé, ou revient en arrière en cas de refus.

| Couche      | Choix                                                                            |
| ----------- | -------------------------------------------------------------------------------- |
| Interface   | React 19, TypeScript strict, Vite, React Router, lucide-react                    |
| API         | Fastify 5, zod, cookies signés `httpOnly`, mots de passe hachés avec scrypt      |
| Données     | PostgreSQL 16, migrations SQL appliquées au démarrage                            |
| Tests       | Vitest, PGlite (Postgres en mémoire) pour l’API                                  |
| Déploiement | Docker Compose, nginx non root, conteneurs en lecture seule sans capacités Linux |

Toutes les heures sont stockées en ISO 8601 et affichées dans le fuseau du logement avec `Intl.DateTimeFormat`. Chaque statut combine une couleur, une icône et un libellé en toutes lettres, et les modales gardent le focus et se ferment avec Échap.

## Installation

### Avec Docker

Docker et Docker Compose suffisent.

```bash
git clone https://github.com/tomfosse/airbnb-rent-dashboard.git
cd airbnb-rent-dashboard
cp .env.example .env
```

Dans `.env`, renseignez au minimum `POSTGRES_PASSWORD`, le même mot de passe dans `DATABASE_URL`, et un `SESSION_SECRET` d’au moins 32 caractères (`openssl rand -base64 48`). Puis :

```bash
docker compose up -d --build
docker compose exec api node build/create-user.js --email claire@exemple.fr --name "Claire Dumas"
```

La commande affiche un mot de passe temporaire. L’application est disponible sur `http://localhost:8080`.

<img src="docs/screenshots/connexion.png" alt="Page de connexion" width="420" />

`compose.yaml` lance trois services :

| Service | Image                                     | Rôle                                                          |
| ------- | ----------------------------------------- | ------------------------------------------------------------- |
| `db`    | `postgres:16-alpine`                      | Base de données, volume `db-data`                             |
| `api`   | Node 22, dépendances de production seules | API Fastify, migrations au démarrage, utilisateur non root    |
| `web`   | `nginx-unprivileged`                      | Interface, proxy vers `/api`, en-têtes de sécurité, port 8080 |

### En développement

Node.js 22 et une base PostgreSQL 16 sont nécessaires. Pour une base locale :

```bash
docker run -d --name rent-manager-db -p 5432:5432 -e POSTGRES_USER=rent_manager -e POSTGRES_PASSWORD=change-me -e POSTGRES_DB=rent_manager postgres:16-alpine
```

Dans `.env`, `DATABASE_URL=postgres://rent_manager:change-me@localhost:5432/rent_manager`, puis :

```bash
npm install
npm run dev:api
npm run dev
```

L’API applique les migrations au démarrage, Vite redirige `/api` vers `http://localhost:3001`.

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

### Comptes

Un compte se crée en ligne de commande, avec un mot de passe temporaire affiché une seule fois :

```bash
npm run user:create -- --email claire@exemple.fr --name "Claire Dumas" --role host
npm run user:create -- --email ines@exemple.fr --name "Inès Morel" --role cleaner
npm run user:create -- --email hugo@exemple.fr --name "Hugo Lemaire" --role cohost --listings studio-canal,appartement-halles
```

### Configuration

| Variable                | Défaut                   | Rôle                                                                   |
| ----------------------- | ------------------------ | ---------------------------------------------------------------------- |
| `DATABASE_URL`          |                          | Connexion PostgreSQL                                                   |
| `POSTGRES_PASSWORD`     |                          | Mot de passe de la base créée par Docker Compose                       |
| `SESSION_SECRET`        |                          | Signature du cookie de session, 32 caractères minimum                  |
| `SESSION_TTL_DAYS`      | `30`                     | Durée d’une session                                                    |
| `APP_URL`               |                          | Adresse publique de l’application                                      |
| `PORT`                  | `3001`                   | Port de l’API                                                          |
| `RENT_MANAGER_MODE`     | `accounts`               | `accounts` pour la connexion par compte, `demo` pour une démo publique |
| `RELAIS_PORT`           | `8080`                   | Port exposé par Docker Compose                                         |
| `AIRBNB_CLIENT_ID`      |                          | Identifiant de l’application partenaire Airbnb                         |
| `AIRBNB_CLIENT_SECRET`  |                          | Secret associé, jamais exposé côté navigateur                          |
| `AIRBNB_REDIRECT_URI`   |                          | URL de retour après l’autorisation de l’hôte                           |
| `AIRBNB_WEBHOOK_SECRET` |                          | Vérification de la signature des notifications entrantes               |
| `AIRBNB_API_BASE_URL`   | `https://api.airbnb.com` | URL de l’API, à changer pour l’environnement de test                   |

En mode `demo`, l’API sert un espace en lecture seule sans connexion : le sélecteur « Vue de » permet de passer d’une personne à l’autre et les changements restent dans le navigateur de chaque visiteur.

### Sauvegarde

```bash
docker compose exec db pg_dump -U rent_manager rent_manager | gzip > rent-manager.sql.gz
gunzip -c rent-manager.sql.gz | docker compose exec -T db psql -U rent_manager rent_manager
```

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

## Organisation du code

```
server/
  migrations/     schéma PostgreSQL
  cli/            création de comptes
  app.ts          routes Fastify
  repository.ts   lecture et écriture de l’espace de travail
  permissions.ts  droits par rôle et par logement
src/
  domain/         types, règles de préparation, marge, conflits, simulation
  store/          reducer partagé avec l’API, client HTTP, contexte React
  lib/            formatage des heures dans le fuseau du logement
  components/     shell, badges de statut, modales, messages
  pages/          un dossier par écran
docs/screenshots/ captures utilisées dans ce README
```
