# PrepMyMeal (v2)

Menus de la semaine et liste de courses partagée, pour deux.

- **Semaine** : 10 propositions chaque semaine (on évite les plats des 3 dernières semaines, on favorise la saison). On en choisit jusqu'à 7 : un dîner pour deux + le déjeuner de Luka le lendemain (≈ 2,7 portions par plat).
- **Courses** : liste générée et regroupée par rayon, cases cochées partagées entre les téléphones, articles libres.
- **Recettes** : macros et coût estimé par portion.

Application statique (HTML/JS, sans build), publiée sur GitHub Pages. Le tableau de bord
[PhoneDash](https://github.com/Kez0X/PhoneDash) réutilise `core.js`.

## Données

Schéma `repas` dans le projet Supabase de Pingo (isolé : aucune table exposée, accès par les
fonctions `public.repas_*` avec la clé du foyer).

- `supabase/repas/schema.sql` : tables et fonctions (idempotent)
- `supabase/repas/catalogue.py` : ingrédients et recettes → `python3 -I catalogue.py > seed.sql`

La clé du foyer se saisit une fois par appareil, ou via un lien `…/PrepMyMeal/#cle=…`.

L'ancienne version Next.js est conservée dans la branche `v1-nextjs`.
