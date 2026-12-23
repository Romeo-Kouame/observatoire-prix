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

- `src/app/` : les pages (une adresse = un dossier).
- `src/components/` : en-tête, pied de page, bouton de thème…
- `src/lib/site.ts` : adresses communes (API, portail de l'OCPV, dépôt).
- Les couleurs ne viennent que de `src/app/globals.css`. Les couleurs par défaut de Tailwind
  sont retirées, pour qu'aucune teinte hors charte ne s'y glisse.
