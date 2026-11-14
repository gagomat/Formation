// Everything you need to fill in before going live is in this file.
// Empty values are reported as warnings by `npm run build`.
export default {
  // Final public URL, without trailing slash (used for canonical URLs, hreflang, sitemap).
  siteUrl: "https://example.com",

  // Site name shown in the header and in page titles.
  siteName: { en: "Steam & Water Properties", fr: "Propriétés Eau & Vapeur" },

  // Legal information (a site published from France must identify its publisher and host — "mentions légales", loi n° 2004-575 dite LCEN).
  publisher: {
    name: "", // your name or company name
    contactEmail: "", // public contact address
    host: "", // hosting provider: name, address, phone
  },

  // Google AdSense. Leave `client` empty to build the site without any ad code.
  adsense: {
    client: "", // e.g. "ca-pub-1234567890123456"
    slots: {
      belowTool: "", // ad unit id shown under the calculator
      inContent: "", // ad unit id shown inside the article
    },
  },

  // Optional: Google Search Console verification token (meta tag method).
  googleSiteVerification: "",
};
