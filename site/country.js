"use strict";
// Carte des sépultures d'une fiche pays.
(function () {
  const pts = JSON.parse(document.getElementById("pts").textContent);
  const lang = document.documentElement.lang === "en" ? "en" : "fr";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const map = new maplibregl.Map({
    container: "cmap",
    style: "https://tiles.openfreemap.org/styles/liberty",
    center: [pts[0][0], pts[0][1]],
    zoom: 4,
    dragRotate: false,
    cooperativeGestures: true,   // pas de zoom involontaire en faisant défiler la page
    attributionControl: { compact: true },
  });
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");

  const bounds = new maplibregl.LngLatBounds();
  pts.forEach((p) => bounds.extend([p[0], p[1]]));
  map.fitBounds(bounds, { padding: 40, maxZoom: 12, animate: false });

  map.on("load", () => {
    for (const layer of map.getStyle().layers) {
      if (layer.type === "symbol" && map.getLayoutProperty(layer.id, "text-field")) {
        map.setLayoutProperty(layer.id, "text-field",
          ["coalesce", ["get", `name:${lang}`], ["get", "name_en"], ["get", "name:latin"], ["get", "name"]]);
      }
    }
    map.addSource("graves", {
      type: "geojson",
      data: {
        type: "FeatureCollection",
        features: pts.map(([lon, lat, name, place]) => ({
          type: "Feature", geometry: { type: "Point", coordinates: [lon, lat] }, properties: { name, place },
        })),
      },
    });
    map.addLayer({
      id: "graves", type: "circle", source: "graves",
      paint: { "circle-radius": 6, "circle-color": "#2f5d50", "circle-stroke-color": "#fff", "circle-stroke-width": 2 },
    });
    map.on("click", "graves", (ev) => {
      // Plusieurs personnes peuvent reposer au même endroit : on les liste toutes.
      const f = ev.features;
      const html = `<strong>${esc(f[0].properties.place)}</strong><br>` + f.map((x) => esc(x.properties.name)).join("<br>");
      new maplibregl.Popup({ closeButton: false }).setLngLat(f[0].geometry.coordinates).setHTML(html).addTo(map);
    });
    map.on("mouseenter", "graves", () => { map.getCanvas().style.cursor = "pointer"; });
    map.on("mouseleave", "graves", () => { map.getCanvas().style.cursor = ""; });
  });
})();
