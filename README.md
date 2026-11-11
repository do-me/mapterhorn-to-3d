# Mapterhorn to 3D

Paper Maps is a browser studio for turning [Mapterhorn](https://mapterhorn.com/) elevation data into path-traced PNGs and printable STL reliefs. Select an area, style the terrain, and use **Copy link** to share the selection, camera, and settings.

## Run locally

Use Node.js 22.12+ and pnpm 12.15.0. The studio needs a recent browser with WebGPU and hardware acceleration.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:5173](http://localhost:5173). For a production build, run `pnpm build` and serve `dist/` on an HTTPS static host. The browser fetches tiles and renders locally. No API keys or backend are required.

## Examples

Start the local server to open the editable scenes. The previews also work directly on GitHub.

| Scene | What it shows | Preview |
| --- | --- | --- |
| [Tre Cime](http://localhost:5173/#example=tre-cime) | Paper Mario relief with fully separated rows | [Image](public/examples/tre-cime.webp) |
| [Bromo](http://localhost:5173/#example=bromo) | Paper Mario caldera with partially cut columns | [Image](public/examples/bromo.webp) |
| [Mount Fuji](http://localhost:5173/#example=fuji) | Porcelain summit with an elevation cutoff and perspective camera | [Image](public/examples/fuji.webp) |
| [Grand Canyon](http://localhost:5173/#example=grand-canyon) | Sandstone tint, terraced elevations, and low sunlight | [Image](public/examples/grand-canyon.webp) |
| [Madeira](http://localhost:5173/#example=madeira) | Natural relief with the ocean cut away | [Image](public/examples/madeira.webp) |
| [Vestrahorn](http://localhost:5173/#example=vestrahorn) | Free-shape coastal relief with warm sun and cool sky light | [Image](public/examples/vestrahorn.webp) |
| [Meteor Crater](http://localhost:5173/#example=meteor-crater) | Overhead view inside an octagonal selection | [Image](public/examples/meteor-crater.webp) |
| [Yosemite Valley](http://localhost:5173/#example=yosemite) | Printable relief with a 180 mm longest side and 2.5 mm base | [Image](public/examples/yosemite.webp) |

In the studio, drag to orbit, right-drag to pan, and scroll to zoom. Drag a number field vertically to adjust it, or type a value. Positive ground offsets cut away low terrain. PNG uses the chosen render size. STL exports in millimetres with Z up and a flat underside, preserving holes and separate pieces.

## Credits

- Elevation and example imagery: [Mapterhorn and its contributing data providers](https://mapterhorn.com/attribution/), via [Source Cooperative](https://source.coop/mapterhorn/mapterhorn). The previews are rendered by the app from these elevation tiles.
- Selection map: [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/), [PMTiles](https://github.com/protomaps/PMTiles) ([license](public/licenses/pmtiles.txt)), [OpenFreeMap](https://openfreemap.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Rendering and export: [Three.js](https://threejs.org/) (including STLExporter) and Garrett Johnson’s [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) and [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh). [Vite](https://vite.dev/) builds the app and writes bundled dependency notices to `dist/third-party-licenses.md`.
- Paper relief: [How to create Paper (Mario) Maps](https://geo.rocks/post/paper-maps/) by Dominik Weckmüller, with inspiration from Helen McKenzie and [Aerialod](https://ephtracy.github.io/index.html?page=aerialod) by Ephtracy.
