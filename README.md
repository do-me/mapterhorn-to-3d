# Maptherhorn to 3D

Maptherhorn to 3D is a browser studio for turning [Mapterhorn](https://mapterhorn.com/) elevation data into path-traced PNGs and printable STL reliefs. Select an area, style the terrain, and use **Copy link** to share the selection, camera, and settings.

## Run locally

Use Node.js 22.12+ and pnpm 12.15.0. The studio needs a recent browser with WebGPU and hardware acceleration.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:5173](http://localhost:5173). For a production build, run `pnpm build` and serve `dist/` on an HTTPS static host. The browser fetches tiles and renders locally. No API keys or backend are required.

## Examples

Start the local server to open any of the 30 editable scenes. [Preview images](public/examples/) are available directly on GitHub.

- **Paper Mario:** [Tre Cime](http://localhost:5173/#example=tre-cime) · [Bromo](http://localhost:5173/#example=bromo) · [Matterhorn](http://localhost:5173/#example=matterhorn) · [Zhangjiajie](http://localhost:5173/#example=zhangjiajie)
- **Mountains and ice:** [Machapuchare](http://localhost:5173/#example=machapuchare) · [Denali](http://localhost:5173/#example=denali) · [Torres del Paine](http://localhost:5173/#example=torres-del-paine) · [Perito Moreno](http://localhost:5173/#example=perito-moreno) · [Aletsch Glacier](http://localhost:5173/#example=aletsch)
- **Islands and coasts:** [Madeira](http://localhost:5173/#example=madeira) · [Vestrahorn](http://localhost:5173/#example=vestrahorn) · [Santorini](http://localhost:5173/#example=santorini) · [Lofoten](http://localhost:5173/#example=lofoten) · [Milford Sound](http://localhost:5173/#example=milford-sound) · [Bora Bora](http://localhost:5173/#example=bora-bora)
- **Volcanoes and craters:** [Mount Fuji](http://localhost:5173/#example=fuji) · [Meteor Crater](http://localhost:5173/#example=meteor-crater) · [Crater Lake](http://localhost:5173/#example=crater-lake) · [Kīlauea](http://localhost:5173/#example=kilauea) · [Mount St. Helens](http://localhost:5173/#example=mount-st-helens)
- **Deserts and canyons:** [Grand Canyon](http://localhost:5173/#example=grand-canyon) · [Eye of the Sahara](http://localhost:5173/#example=richat) · [Sossusvlei](http://localhost:5173/#example=sossusvlei) · [Bryce Canyon](http://localhost:5173/#example=bryce-canyon) · [Monument Valley](http://localhost:5173/#example=monument-valley) · [Horseshoe Bend](http://localhost:5173/#example=horseshoe-bend) · [Blyde River Canyon](http://localhost:5173/#example=blyde-river) · [Mount Roraima](http://localhost:5173/#example=roraima)
- **Print-ready reliefs:** [Yosemite Valley](http://localhost:5173/#example=yosemite) · [Table Mountain](http://localhost:5173/#example=table-mountain)

In the studio, drag to orbit, right-drag to pan, and scroll to zoom. Drag a number field vertically to adjust it, or type a value. Positive ground offsets cut away low terrain. PNG uses the chosen render size. STL exports in millimetres with Z up and a flat underside, preserving holes and separate pieces.

## Credits

- Elevation and example imagery: [Mapterhorn and its contributing data providers](https://mapterhorn.com/attribution/), via [Source Cooperative](https://source.coop/mapterhorn/mapterhorn). The previews are rendered by the app from these elevation tiles.
- Selection map: [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/), [PMTiles](https://github.com/protomaps/PMTiles) ([license](public/licenses/pmtiles.txt)), [OpenFreeMap](https://openfreemap.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Rendering and export: [Three.js](https://threejs.org/) (including STLExporter) and Garrett Johnson’s [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) and [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh). [Vite](https://vite.dev/) builds the app and writes bundled dependency notices to `dist/third-party-licenses.md`.
- Paper relief: [How to create Paper (Mario) Maps](https://geo.rocks/post/paper-maps/) by Dominik Weckmüller, with inspiration from Helen McKenzie and [Aerialod](https://ephtracy.github.io/index.html?page=aerialod) by Ephtracy.
