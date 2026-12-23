# Site public

Next.js 16 (App Router, Cache Components), TypeScript et Tailwind CSS 4. Le parcours, les écrans
et les règles de design sont décrits dans [../docs/site.md](../docs/site.md).

```bash
cd site
npm ci
cp .env.example .env.local   # adresse de l'API
npm run dev                  # http://localhost:3000
npm run lint && npm run build
```

L'API doit tourner, y compris pour `npm run build` : l'accueil est construit avec les vraies
données (`python api/manage.py runserver` à la racine du dépôt). La CI fait de même avec les
bulletins de démonstration.

**Données et cache.** Les pages sont statiques. Chaque appel à l'API est gardé une heure (profil
`bulletin` dans `next.config.ts`), puis refait en arrière-plan. Si l'API ne répond pas, la
dernière version reste servie jusqu'à 30 jours. Les semaines passées (`/semaines/<date>`) sont
construites à leur première visite, puis gardées.

- `src/app/` : les pages (une adresse = un dossier).
- `src/components/` : en-tête, pied de page, bouton de thème, fil d'Ariane ; `accueil/` pour
  « Quoi de neuf », `produit/` pour la courbe, les barres par région et la liste des produits.
- `src/lib/api.ts` : lecture de l'API, avec le cache.
- `src/lib/accueil.ts` : données d'une semaine (hausses, baisses, régions).
- `src/lib/produit.ts` : données d'un produit, mises sous forme compacte pour être intégrées à la
  page ; leurs types, utilisables dans le navigateur, sont dans `donnees-produit.ts`.
- `src/lib/semaines.ts`, `format.ts`, `graphique.ts` : calendrier, typographie des chiffres,
  échelles et essaim de points. Des fonctions pures, testables seules.
- `src/lib/site.ts` : adresses communes (API, portail de l'OCPV, dépôt).
- Les couleurs ne viennent que de `src/app/globals.css`. Les couleurs par défaut de Tailwind
  sont retirées, pour qu'aucune teinte hors charte ne s'y glisse.
