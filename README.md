# Saveurs Nomades — le menu du samedi

Site de **Saveurs Nomades**, restaurant en ligne de cuisine africaine faite maison à Éragny (95) :
le menu du samedi, la commande en une minute envoyée sur WhatsApp, et un espace gérante.

## Ce que fait le site

- **Menu du samedi** calculé automatiquement : date du prochain service, compte à rebours jusqu'à la date limite
  (vendredi 20h par défaut), puis bascule toute seule sur le samedi suivant.
- **Commande guidée** : plat → accompagnement inclus → quantité ; retrait à Éragny sur un créneau ou livraison par ville
  (frais par ville, « à confirmer » ou « sur demande ») ; acompte de 50 % calculé ; message WhatsApp entièrement rédigé.
- Chaque commande est **enregistrée** (référence SN-0001…) avant l'ouverture de WhatsApp.
- « Comme la dernière fois ? » pour les clients fidèles, rappel agenda (.ics), « Je le réclame » pour les plats absents.
- **Espace gérante** (`/admin`) : commandes en temps réel avec alerte sonore, suivi acompte → prête → remise,
  messages WhatsApp prêts (demande d'acompte, confirmation, « c'est prêt »), récap cuisine (quantités par plat et
  par accompagnement, retraits par créneau, livraisons par ville, impression), menu de la semaine à cocher
  (spécial, épuisé), catalogue avec photos, réglages (date limite, créneaux, villes et frais, acompte, WhatsApp).

## Technique

React 19 + TypeScript + Vite + Tailwind 4. Données dans le projet Supabase partagé des restaurants
(tables `resto_*`, restaurant `saveurs-nomades`). Les prix sont en **centimes d'euro**.

- `resto_restaurants.config` : réglages (fuseau, jours et heures, créneaux, zones de livraison, annonce, mode démo).
- `resto_plats` : catalogue (`du_jour` = au menu cette semaine, `plat_du_chef` = spécial, `epuise`, `avec_accompagnement`…).
- `resto_commandes` : commandes (lecture et modification réservées à la gérante, règles RLS).
- `resto_reclamations` : les « Je le réclame ».
- Fonctions publiques : `resto_passer_commande` (revérifie prix, plats, accompagnements et zone), `resto_reclamer_plat`,
  `resto_prochain_service`.

Variables (valeurs par défaut dans `src/lib/supabase.ts`) : `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_RESTAURANT_SLUG`.

```bash
npm install
npm run dev
npm run build
```

## Avant la mise en ligne réelle

1. Réglages → « WhatsApp qui reçoit les commandes » : mettre le numéro de Saveurs Nomades (33745688992).
2. Réglages → désactiver le message « maquette » et supprimer les données de démonstration.
3. Changer le mot de passe du compte gérante.
