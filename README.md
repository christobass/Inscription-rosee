# Comme la rosée de l’Hermon

Application en français pour un seul événement. Le titre, le groupe et la date proviennent de l’affiche hermon.jpg. Compléter le lieu et l’heure quand ils seront connus et vérifier l’indicatif dans `event.js`. Le contrôle de longueur spécifique au Burkina Faso et l’affichage GMT se trouvent dans `main.js`. L’inscription reste ouverte le jour J.

## Essai local

Avec Node.js 24, lancer `npm ci` puis `npm run dev -- --mode demo` dans le dossier du projet sans configuration Supabase. Ouvrir l’adresse localhost affichée. Pour générer un fichier autonome dans le dossier parent, lancer `npm run demo`. Cette commande remplace aussi dist par la démo. Ne jamais publier ce dossier de démo.

La démo utilise le stockage local du navigateur et donne libre accès à l’espace organisateur. Utiliser des données fictives et le même navigateur pour tous les essais. Effacer les données du site après essai. Le fichier autonome peut avoir des restrictions de caméra ou de stockage selon le navigateur.

## Mise en service

1. Créer un projet Supabase dédié. Dans SQL Editor, exécuter tout le contenu de [supabase/setup.sql](supabase/setup.sql).
2. Dans Authentication, désactiver la création libre de comptes. Créer un compte confirmé par organisateur avec e-mail et mot de passe. Copier son identifiant UUID et l’ajouter à la liste autorisée dans SQL Editor en remplaçant la valeur ci-dessous.

```sql
insert into effata.equipe (uid) values ('UUID_DU_COMPTE');
```

Pour retirer l’accès, exécuter `delete from effata.equipe where uid = 'UUID_DU_COMPTE';` et fermer la session sur les appareils partagés. Chaque membre autorisé peut consulter et exporter tous les numéros.

3. Pour tester en local avec Supabase, créer un fichier .env.local à la racine et lancer `npm run dev`.

```ini
VITE_SUPABASE_URL=https://REFERENCE.supabase.co
VITE_SUPABASE_KEY=sb_publishable_REMPLACER
```

Utiliser uniquement la clé publique publishable du projet. Le navigateur reçoit cette valeur. Ne jamais y placer un mot de passe, une clé secrète ou service_role. Ne jamais ajouter les exports au dépôt.

4. Créer un dépôt GitHub vide. Placer le contenu du dossier hermon à la racine, y compris .github et package-lock.json. Dans Settings → Pages, sélectionner GitHub Actions. Dans Settings → Secrets and variables → Actions → Variables, créer les deux variables du bloc précédent. Depuis le dépôt local, après avoir remplacé COMPTE et DEPOT, exécuter les commandes suivantes.

```sh
git remote add origin https://github.com/COMPTE/DEPOT.git
git push -u origin main
```

Si vous partez du ZIP sans historique Git, exécuter auparavant `git init -b main`, `git add .` et `git commit -m "Première version Hermon"`. Vérifier le déploiement dans Actions. Le workflow reconstruit la version Supabase à chaque envoi sur main.

## Répétition avant ouverture

- Sur un téléphone, ouvrir le site HTTPS, inscrire une personne fictive et télécharger le QR. Le numéro est collecté sans vérification ni envoi automatique de message. Le QR sert de billet et peut être transféré.
- Sur un autre appareil connecté en organisateur, autoriser la caméra, scanner le billet puis le rescanner. Vérifier le signalement du second passage. Comparer le nom affiché avec celui de la personne. Un code inconnu ne valide aucune entrée.
- Pour un billet perdu, rechercher le participant, vérifier son identité et sélectionner Pointer. Pour un nouvel arrivant, choisir Nouvelle inscription, puis revenir dans l’espace organisateur et le pointer. Un même numéro peut servir à plusieurs noms différents.
- Actualiser la liste pour voir les entrées des autres postes. Tester les filtres et ouvrir le CSV dans un tableur au format UTF-8 avec séparateur point-virgule. Seules les lignes filtrées sont exportées.
- Prévoir une connexion Internet aux entrées et une liste de secours conservée par un responsable. Le site ne synchronise pas de pointages hors ligne.

## Avant diffusion publique

Préciser aux participants qui reçoit leurs données, l’usage du numéro, la durée de conservation et un contact pour toute demande. Fixer une date de suppression, y compris pour les exports. Le formulaire public permet des inscriptions automatisées et signale les doublons. Pour une diffusion large, ajouter une protection contre les abus avec vérification côté serveur et retirer alors l’accès direct à la fonction publique d’inscription. La liste est chargée en entier, à tester avec le volume attendu. Utiliser une base dédiée par événement pour cette version.
