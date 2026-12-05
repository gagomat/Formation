"use strict";
// Applique à la carte MapLibre les réglages du thème CSS actif (variables --map-*).
window.MapTheme = (function () {
  const css = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const styleUrl = () => `https://tiles.openfreemap.org/styles/${css("--map-style") || "liberty"}`;

  function apply(map, lang) {
    const land = css("--map-land"), water = css("--map-water");
    const label = css("--map-label"), halo = css("--map-halo"), boundary = css("--map-boundary");
    const road = css("--map-road");
    for (const layer of map.getStyle().layers) {
      const id = layer.id;
      if (layer.type === "symbol" && map.getLayoutProperty(id, "text-field")) {
        // Libellés dans la langue de la page (repli : anglais, nom latin, nom local).
        map.setLayoutProperty(id, "text-field",
          ["coalesce", ["get", `name:${lang}`], ["get", "name_en"], ["get", "name:latin"], ["get", "name"]]);
        if (label) map.setPaintProperty(id, "text-color", label);
        if (halo) map.setPaintProperty(id, "text-halo-color", halo);
      } else if (layer.type === "background" && land) {
        map.setPaintProperty(id, "background-color", land);
      } else if (layer.type === "fill" && id === "water" && water) {
        map.setPaintProperty(id, "fill-color", water);
      } else if (layer.type === "fill" && land && !layer.paint?.["fill-pattern"]) {
        // Thème « à plat » : terres d'une seule couleur, sans végétation ni bâtiments marqués.
        map.setPaintProperty(id, "fill-color", land);
      } else if (layer.type === "line" && /boundary/.test(id) && boundary) {
        map.setPaintProperty(id, "line-color", boundary);
      } else if (layer.type === "line" && /^waterway/.test(id) && water) {
        map.setPaintProperty(id, "line-color", water);
      } else if (layer.type === "line" && road && !layer.paint?.["line-pattern"]) {
        // Routes, voies ferrées… atténuées pour ne pas concurrencer le tracé du jeu.
        map.setPaintProperty(id, "line-color", road);
      }
    }
  }

  const route = () => ({
    color: css("--route") || "#c0392b",
    width: parseFloat(css("--route-width")) || 2,
    dash: (css("--route-dash") || "2 2").split(/\s+/).map(Number),
  });

  // Épingle : un <div> dont l'image vient du thème (.pin-guess / .pin-truth).
  function pin(kind) {
    const el = document.createElement("div");
    el.className = `pin pin-${kind}`;
    return { element: el, anchor: css(`--pin-${kind}-anchor`) || "bottom" };
  }

  return { css, styleUrl, apply, route, pin };
})();
