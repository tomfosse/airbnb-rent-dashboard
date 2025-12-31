# Changelog

Les changements notables de Rent manager sont listés ici. Le format suit [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) et les versions suivent le [versionnage sémantique](https://semver.org/lang/fr/).

## [Unreleased]

### Ajouté

- Bloc « À traiter maintenant » en tête du tableau de bord : incidents bloquants, étapes en retard ou sans responsable et marges de moins de 30 minutes, avec l’heure limite et un lien direct vers l’action.
- Explication du statut sur la fiche de rotation, avec la règle qui le décide.
- Heure réelle de fin de chaque étape, enregistrée quand elle est terminée.
- Verdict de la simulation d’arrivée anticipée : l’horaire est tenable, ou les étapes à déplacer avec leur responsable.
- Liste jour par jour des prochaines préparations sur téléphone, à la place de la grille.

### Modifié

- Le signalement d’un incident reste en brouillon sur l’appareil tant qu’il n’est pas envoyé, et dit clairement si l’envoi a réussi.
- Un incident renvoyé après une coupure n’est jamais créé deux fois.
- Une réponse à une mission n’est confirmée qu’une fois enregistrée.
- Petits libellés plus contrastés et plus grands, heure limite affichée sur chaque arrivée.
- La démo indique que ses données et l’activité Airbnb sont simulées.

### Corrigé

- Une modification que le serveur n’a pas reçue n’apparaît plus comme enregistrée.
- La démo recharge les données du serveur quand elles changent, au lieu de garder l’ancienne copie du navigateur.

## [1.1.0] - 2025-12-19

### Ajouté

- API Node (Fastify) avec stockage PostgreSQL et migrations appliquées au démarrage.
- Comptes avec connexion par email et mot de passe, rôles hôte, co-hôte et prestataire, et droits vérifiés par l’API à chaque action.
- Création des comptes en ligne de commande avec `npm run user:create`.
- Mode `demo` en lecture seule, sans connexion, où les changements restent dans le navigateur du visiteur.
- Tableau de bord avec l’activité Airbnb en bandeau, la synchronisation, la journée de l’équipe et les versements.
- Onglet Annonces trié par taux d’occupation, avec la photo de chaque logement.
- Page par annonce avec ses séjours, ses accès, son équipe et le suivi des rotations.
- Écran d’attente quand aucun logement n’est encore enregistré.
- Image Docker pour l’API et l’interface, avec Docker Compose et PostgreSQL.
- Écran de rechargement quand une page plante, au lieu d’une page blanche.
- Intégration continue : lint, format, types, tests, build et images Docker à chaque push.
- Publication des images sur le registre GitHub et création de la release à chaque tag de version.

### Modifié

- Nouvelle barre de navigation en haut de page et polices système.
- Planning de la semaine plus lisible d’un coup d’œil.
- Une carte d’annonce s’ouvre au clic sur toute sa surface.
- Le dépôt ne contient plus de données de démonstration : un espace neuf démarre vide.

### Supprimé

- Onglet de passation entre co-hôtes, remplacé par la page de chaque annonce.

### Corrigé

- Badge des réservations annulées et valeurs par défaut du formulaire d’incident.
- Message d’erreur de configuration qui répétait le nom de la variable.

### Sécurité

- Connexion limitée à cinq échecs par quart d’heure pour une même adresse IP et un même email.
- Temps de réponse identique pour un email inconnu et un mauvais mot de passe.
- Sessions expirées supprimées à chaque connexion.

## [1.0.0] - 2025-11-07

### Ajouté

- Statut de chaque arrivée (Prêt, Planifié, À organiser, À risque) calculé à partir des étapes, des incidents et de la marge de préparation.
- Vue du jour avec les arrivées et les départs, filtrables par statut et par logement.
- Fiche de rotation avec la chronologie, les étapes et l’historique des actions.
- Affectation des missions avec créneaux et alerte en cas de chevauchement.
- Signalement, qualification et clôture des incidents liés à une arrivée.
- Vue mobile des missions pour les prestataires et les co-hôtes.
- Simulation d’une arrivée anticipée avant de l’accepter.
- Planning sur sept jours avec les rotations et les chevauchements.
- Passation entre co-hôtes avec résumé et notes.
- Historique des rotations passées avec la cause des retards.
- Annulation d’une réservation et revue des missions encore ouvertes.
- Confirmation après chaque action et indications pour compléter le planning.

[Unreleased]: https://github.com/tomfosse/airbnb-rent-dashboard/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/tomfosse/airbnb-rent-dashboard/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/tomfosse/airbnb-rent-dashboard/releases/tag/v1.0.0
