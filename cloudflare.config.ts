// Configuration Cloudflare (CLI « cf »). Le site est statique : pas de code
// serveur, seulement les fichiers du dossier site/ (déployés avec
// « npx cf deploy ./site »).
import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "ou-repose-t-il",
    compatibilityDate: "2026-12-05",
    assets: {
      // page.html est servie sans « / » final, dossier/index.html avec.
      htmlHandling: "auto-trailing-slash",
      // Adresse inconnue : le 404.html le plus proche (un par langue).
      notFoundHandling: "404-page",
    },
  },
});
