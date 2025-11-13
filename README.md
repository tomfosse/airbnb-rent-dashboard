# Rent manager

Dashboard de gestion des arrivées et des rotations pour les hôtes Airbnb.

Rent manager répond à une seule question chaque matin : **quels logements seront prêts à temps, et sur lesquels faut-il agir maintenant ?** Chaque arrivée est reliée à ses étapes de préparation (ménage, contrôle, accès voyageur), à leurs responsables et aux incidents ouverts. Quand quelque chose bloque, l’interface montre la cause et la prochaine action.

> Projet de portfolio UX/UI. Les logements, réservations et personnes sont fictifs, et aucune donnée n’est envoyée à Airbnb.

## Fonctionnalités

| Écran                             | Ce qu’on y fait                                                                                                                                                          |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Aujourd’hui**                   | Arrivées des prochaines 24 h, les arrivées à risque en tête puis par heure. Départs du jour, filtres par logement et par statut, missions à revoir après une annulation. |
| **Fiche de rotation**             | Départ précédent, arrivée, heure limite et marge. Chronologie de la préparation, étapes avec responsable, créneau et échéance, incidents et historique horodaté.         |
| **Affecter une intervention**     | Choix de l’intervenant, du créneau et de l’échéance dans le fuseau du logement, avec un avertissement si la personne a déjà une mission sur le même créneau.             |
| **Mes interventions** (mobile)    | La prochaine mission en haut avec ses actions : accepter, refuser, terminer, signaler un incident.                                                                       |
| **Simuler une arrivée anticipée** | Marge avant et après, étapes qui provoquent le dépassement. L’horaire de la réservation ne change qu’après une confirmation explicite.                                   |
| **Planning**                      | Sept jours, une ligne par logement : séjours, interventions, rotations courtes, chevauchements et plannings incomplets.                                                  |
| **Passation**                     | Arrivées à surveiller, incidents ouverts, décisions récentes et notes entre co-hôtes, copiables en texte brut.                                                           |
| **Historique**                    | Rotations passées filtrables par logement et causes de retard récurrentes.                                                                                               |

## Règles de préparation

Le statut d’une rotation est recalculé à chaque changement et les règles sont évaluées dans cet ordre :

1. **Prêt** : toutes les étapes obligatoires sont terminées et aucun incident bloquant n’est ouvert.
2. **À risque** : un incident bloquant est ouvert, une étape obligatoire a dépassé son échéance, ou la fin estimée de la préparation dépasse l’heure limite.
3. **À organiser** : une étape obligatoire attend un responsable, un créneau ou une confirmation.
4. **Planifié** : tout le reste est confirmé et tient avant l’heure limite.

L’heure limite correspond à l’heure d’arrivée moins 30 minutes. La fin estimée enchaîne les étapes dans leur ordre : un ménage qui déborde décale le contrôle qui le suit. Si une étape obligatoire n’a pas de créneau, la marge est affichée comme inconnue.

Le code se trouve dans `src/domain/readiness.ts` et `src/domain/schedule.ts`.

## Scénario de démo

La démo se déroule le vendredi 17 octobre 2025 à 9 h 40, chez Nora, qui gère quatre appartements à Marseille.

1. Sur **Aujourd’hui**, le _Studio Panier_ apparaît en tête : **À risque · Accès bloqué**.
2. Dans la fiche de rotation, Nora attribue la vérification de l’accès à Yanis, son co-hôte.
3. Avec le sélecteur « Vue de », passez sur Yanis : il accepte la mission depuis **Mes interventions**, ouvre la fiche, clôture l’incident puis termine ses étapes. Une fois le ménage terminé par Lucie, le studio passe à **Prêt**.
4. Sur le _Loft Prado_, le voyageur demande à arriver à 14 h 30. La simulation affiche un dépassement de 25 minutes et l’arrivée reste à 15 h tant que Nora ne confirme pas.

Le bouton **En ligne / Hors ligne** simule une coupure réseau pour voir comment le formulaire d’incident gère un échec d’enregistrement. Les changements sont conservés dans le navigateur. **Réinitialiser la démo** recharge le jeu de données d’origine.

## Lancer le projet

Node.js 20.19 ou plus récent est nécessaire.

```bash
npm install
npm run dev
```

| Script           | Rôle                                                      |
| ---------------- | --------------------------------------------------------- |
| `npm run dev`    | Serveur de développement Vite                             |
| `npm run build`  | Vérification TypeScript puis build de production          |
| `npm test`       | Tests Vitest des règles métier, du reducer et du scénario |
| `npm run lint`   | ESLint                                                    |
| `npm run format` | Prettier                                                  |

## Déploiement avec Docker

L’image est construite en deux étapes : Node compile l’application, puis seul le dossier `dist` est servi par nginx (image `nginx-unprivileged`, utilisateur non root, port 8080).

```bash
cp .env.example .env
docker compose up -d --build
```

L’application est alors disponible sur `http://localhost:8080`. Le port exposé se change avec `RELAIS_PORT` dans `.env`.

| Élément                        | Détail                                                                                                |
| ------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `Dockerfile`                   | Build Vite puis image nginx sans privilèges                                                           |
| `docker/nginx.conf`            | Retour vers `index.html` pour les routes de l’application, gzip, cache long sur `/assets`, `/healthz` |
| `docker/security-headers.conf` | En-têtes de sécurité, dont la Content-Security-Policy                                                 |
| `compose.yaml`                 | Système de fichiers en lecture seule, capacités retirées, healthcheck et redémarrage automatique      |

Pour suivre l’état du conteneur :

```bash
docker compose ps
docker compose logs -f web
```

Les données de la démo restent dans le navigateur de chaque visiteur : le conteneur ne stocke rien et peut être recréé à tout moment.

## Organisation du code

```
src/
  domain/      types, règles de préparation, marge, conflits, simulation
  data/        jeu de données fictif de la démo
  store/       reducer, contexte React, sélecteurs, persistance locale
  lib/         formatage des heures dans le fuseau du logement
  components/  shell, badges de statut, modales, messages
  pages/       un dossier par écran
```

## Choix techniques

- React 19, TypeScript et Vite, sans bibliothèque d’état : un reducer suffit pour une démo locale et garde l’historique de chaque action.
- Toutes les heures sont stockées en ISO 8601 et affichées dans le fuseau du logement avec `Intl.DateTimeFormat`.
- Chaque statut combine une couleur, une icône et un libellé en toutes lettres. Les modales gardent le focus et se ferment avec Échap.
