// Configuration Cloudflare (CLI « cf »). Le site est statique : pas de code
// serveur, seulement les fichiers du dossier site/ (déployés avec
// « npx cf deploy ./site »).
import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "tombtrotter",
    compatibilityDate: "2026-12-05",
    // Rattachés à chaque mise en ligne (Cloudflare crée le DNS et le certificat).
    // www est redirigé vers tombtrotter.com par une règle de redirection (voir README).
    domains: ["tombtrotter.com", "www.tombtrotter.com"],
    assets: {
      // page.html est servie sans « / » final, dossier/index.html avec.
      htmlHandling: "auto-trailing-slash",
      // Adresse inconnue : le 404.html le plus proche (un par langue).
      notFoundHandling: "404-page",
    },
  },
});
