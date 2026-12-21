# Maptherhorn to 3D

[![CI](https://github.com/do-me/mapterhorn-to-3d/actions/workflows/ci.yml/badge.svg)](https://github.com/do-me/mapterhorn-to-3d/actions/workflows/ci.yml)
[![Deploy to GitHub Pages](https://github.com/do-me/mapterhorn-to-3d/actions/workflows/pages.yml/badge.svg)](https://github.com/do-me/mapterhorn-to-3d/actions/workflows/pages.yml)

Maptherhorn to 3D is a static browser studio for turning [Mapterhorn](https://mapterhorn.com/) elevation data into path-traced PNGs and printable STL reliefs. Select an area, style the terrain, and use **Copy link** to share the selection, camera, and settings.

**[Open the live studio →](https://do-me.github.io/mapterhorn-to-3d/)** *(requires a recent browser with WebGPU and hardware acceleration; runs fully client-side with no backend or API keys).*

[![Tre Cime in the 3D render studio](docs/screenshots/studio-paper-mario.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=tre-cime)

## Screenshots

| 01 / Select your terrain on the hillshaded map | 02 / Style reliefs and export PNG or STL |
| --- | --- |
| [![Map selection workspace centered on Tre Cime](docs/screenshots/map-selection.webp)](https://do-me.github.io/mapterhorn-to-3d/) | [![Yosemite Valley printable clay relief with STL settings](docs/screenshots/studio-relief-stl.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=yosemite) |

## Examples

Click any image or link below to open the editable scene directly in the live studio. [High-resolution renders](docs/examples/) and all 30 [preview thumbnails](public/examples/) are included in the repository.

| [![Tre Cime — Paper Mario folded rows](docs/examples/tre-cime.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=tre-cime) | [![Grand Canyon — Terraced sandstone](docs/examples/grand-canyon.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=grand-canyon) |
| :---: | :---: |
| [**Tre Cime**](https://do-me.github.io/mapterhorn-to-3d/#example=tre-cime) · Paper Mario folded rows | [**Grand Canyon**](https://do-me.github.io/mapterhorn-to-3d/#example=grand-canyon) · Terraced sandstone |
| [![Madeira — Island silhouette](docs/examples/madeira.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=madeira) | [![Eye of the Sahara — Rings of ochre](docs/examples/richat.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=richat) |
| [**Madeira**](https://do-me.github.io/mapterhorn-to-3d/#example=madeira) · Island silhouette | [**Eye of the Sahara**](https://do-me.github.io/mapterhorn-to-3d/#example=richat) · Rings of ochre |

- **Paper Mario:** [Tre Cime](https://do-me.github.io/mapterhorn-to-3d/#example=tre-cime) · [Bromo](https://do-me.github.io/mapterhorn-to-3d/#example=bromo) · [Matterhorn](https://do-me.github.io/mapterhorn-to-3d/#example=matterhorn) · [Zhangjiajie](https://do-me.github.io/mapterhorn-to-3d/#example=zhangjiajie)
- **Mountains and ice:** [Machapuchare](https://do-me.github.io/mapterhorn-to-3d/#example=machapuchare) · [Denali](https://do-me.github.io/mapterhorn-to-3d/#example=denali) · [Torres del Paine](https://do-me.github.io/mapterhorn-to-3d/#example=torres-del-paine) · [Perito Moreno](https://do-me.github.io/mapterhorn-to-3d/#example=perito-moreno) · [Aletsch Glacier](https://do-me.github.io/mapterhorn-to-3d/#example=aletsch)
- **Islands and coasts:** [Madeira](https://do-me.github.io/mapterhorn-to-3d/#example=madeira) · [Vestrahorn](https://do-me.github.io/mapterhorn-to-3d/#example=vestrahorn) · [Santorini](https://do-me.github.io/mapterhorn-to-3d/#example=santorini) · [Lofoten](https://do-me.github.io/mapterhorn-to-3d/#example=lofoten) · [Milford Sound](https://do-me.github.io/mapterhorn-to-3d/#example=milford-sound) · [Bora Bora](https://do-me.github.io/mapterhorn-to-3d/#example=bora-bora)
- **Volcanoes and craters:** [Mount Fuji](https://do-me.github.io/mapterhorn-to-3d/#example=fuji) · [Meteor Crater](https://do-me.github.io/mapterhorn-to-3d/#example=meteor-crater) · [Crater Lake](https://do-me.github.io/mapterhorn-to-3d/#example=crater-lake) · [Kīlauea](https://do-me.github.io/mapterhorn-to-3d/#example=kilauea) · [Mount St. Helens](https://do-me.github.io/mapterhorn-to-3d/#example=mount-st-helens)
- **Deserts and canyons:** [Grand Canyon](https://do-me.github.io/mapterhorn-to-3d/#example=grand-canyon) · [Eye of the Sahara](https://do-me.github.io/mapterhorn-to-3d/#example=richat) · [Sossusvlei](https://do-me.github.io/mapterhorn-to-3d/#example=sossusvlei) · [Bryce Canyon](https://do-me.github.io/mapterhorn-to-3d/#example=bryce-canyon) · [Monument Valley](https://do-me.github.io/mapterhorn-to-3d/#example=monument-valley) · [Horseshoe Bend](https://do-me.github.io/mapterhorn-to-3d/#example=horseshoe-bend) · [Blyde River Canyon](https://do-me.github.io/mapterhorn-to-3d/#example=blyde-river) · [Mount Roraima](https://do-me.github.io/mapterhorn-to-3d/#example=roraima)
- **Print-ready reliefs:** [Yosemite Valley](https://do-me.github.io/mapterhorn-to-3d/#example=yosemite) · [Table Mountain](https://do-me.github.io/mapterhorn-to-3d/#example=table-mountain)

<details>
<summary>Browse all 30 example thumbnails</summary>

| | | | | |
| :---: | :---: | :---: | :---: | :---: |
| [![Tre Cime](public/examples/tre-cime.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=tre-cime)<br>[Tre Cime](https://do-me.github.io/mapterhorn-to-3d/#example=tre-cime) | [![Bromo](public/examples/bromo.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=bromo)<br>[Bromo](https://do-me.github.io/mapterhorn-to-3d/#example=bromo) | [![Matterhorn](public/examples/matterhorn.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=matterhorn)<br>[Matterhorn](https://do-me.github.io/mapterhorn-to-3d/#example=matterhorn) | [![Zhangjiajie](public/examples/zhangjiajie.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=zhangjiajie)<br>[Zhangjiajie](https://do-me.github.io/mapterhorn-to-3d/#example=zhangjiajie) | [![Mount Fuji](public/examples/fuji.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=fuji)<br>[Mount Fuji](https://do-me.github.io/mapterhorn-to-3d/#example=fuji) |
| [![Grand Canyon](public/examples/grand-canyon.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=grand-canyon)<br>[Grand Canyon](https://do-me.github.io/mapterhorn-to-3d/#example=grand-canyon) | [![Madeira](public/examples/madeira.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=madeira)<br>[Madeira](https://do-me.github.io/mapterhorn-to-3d/#example=madeira) | [![Vestrahorn](public/examples/vestrahorn.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=vestrahorn)<br>[Vestrahorn](https://do-me.github.io/mapterhorn-to-3d/#example=vestrahorn) | [![Meteor Crater](public/examples/meteor-crater.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=meteor-crater)<br>[Meteor Crater](https://do-me.github.io/mapterhorn-to-3d/#example=meteor-crater) | [![Yosemite Valley](public/examples/yosemite.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=yosemite)<br>[Yosemite Valley](https://do-me.github.io/mapterhorn-to-3d/#example=yosemite) |
| [![Eye of the Sahara](public/examples/richat.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=richat)<br>[Eye of the Sahara](https://do-me.github.io/mapterhorn-to-3d/#example=richat) | [![Sossusvlei](public/examples/sossusvlei.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=sossusvlei)<br>[Sossusvlei](https://do-me.github.io/mapterhorn-to-3d/#example=sossusvlei) | [![Santorini](public/examples/santorini.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=santorini)<br>[Santorini](https://do-me.github.io/mapterhorn-to-3d/#example=santorini) | [![Lofoten](public/examples/lofoten.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=lofoten)<br>[Lofoten](https://do-me.github.io/mapterhorn-to-3d/#example=lofoten) | [![Milford Sound](public/examples/milford-sound.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=milford-sound)<br>[Milford Sound](https://do-me.github.io/mapterhorn-to-3d/#example=milford-sound) |
| [![Mount Roraima](public/examples/roraima.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=roraima)<br>[Mount Roraima](https://do-me.github.io/mapterhorn-to-3d/#example=roraima) | [![Machapuchare](public/examples/machapuchare.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=machapuchare)<br>[Machapuchare](https://do-me.github.io/mapterhorn-to-3d/#example=machapuchare) | [![Denali](public/examples/denali.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=denali)<br>[Denali](https://do-me.github.io/mapterhorn-to-3d/#example=denali) | [![Torres del Paine](public/examples/torres-del-paine.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=torres-del-paine)<br>[Torres del Paine](https://do-me.github.io/mapterhorn-to-3d/#example=torres-del-paine) | [![Table Mountain](public/examples/table-mountain.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=table-mountain)<br>[Table Mountain](https://do-me.github.io/mapterhorn-to-3d/#example=table-mountain) |
| [![Crater Lake](public/examples/crater-lake.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=crater-lake)<br>[Crater Lake](https://do-me.github.io/mapterhorn-to-3d/#example=crater-lake) | [![Kīlauea](public/examples/kilauea.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=kilauea)<br>[Kīlauea](https://do-me.github.io/mapterhorn-to-3d/#example=kilauea) | [![Mount St. Helens](public/examples/mount-st-helens.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=mount-st-helens)<br>[Mount St. Helens](https://do-me.github.io/mapterhorn-to-3d/#example=mount-st-helens) | [![Bryce Canyon](public/examples/bryce-canyon.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=bryce-canyon)<br>[Bryce Canyon](https://do-me.github.io/mapterhorn-to-3d/#example=bryce-canyon) | [![Monument Valley](public/examples/monument-valley.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=monument-valley)<br>[Monument Valley](https://do-me.github.io/mapterhorn-to-3d/#example=monument-valley) |
| [![Horseshoe Bend](public/examples/horseshoe-bend.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=horseshoe-bend)<br>[Horseshoe Bend](https://do-me.github.io/mapterhorn-to-3d/#example=horseshoe-bend) | [![Perito Moreno](public/examples/perito-moreno.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=perito-moreno)<br>[Perito Moreno](https://do-me.github.io/mapterhorn-to-3d/#example=perito-moreno) | [![Aletsch Glacier](public/examples/aletsch.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=aletsch)<br>[Aletsch Glacier](https://do-me.github.io/mapterhorn-to-3d/#example=aletsch) | [![Blyde River Canyon](public/examples/blyde-river.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=blyde-river)<br>[Blyde River Canyon](https://do-me.github.io/mapterhorn-to-3d/#example=blyde-river) | [![Bora Bora](public/examples/bora-bora.webp)](https://do-me.github.io/mapterhorn-to-3d/#example=bora-bora)<br>[Bora Bora](https://do-me.github.io/mapterhorn-to-3d/#example=bora-bora) |

</details>

In the studio, drag to orbit, right-drag to pan, and scroll to zoom. Drag a number field vertically to adjust it, or type a value. Positive ground offsets cut away low terrain. PNG uses the chosen render size. STL exports in millimetres with Z up and a flat underside, preserving holes and separate pieces.

## Run locally

Use Node.js 22.12+ and pnpm 12.15.0. The studio needs a recent browser with WebGPU and hardware acceleration.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:5173](http://localhost:5173). For a production build, run `pnpm build` and serve `dist/` on an HTTPS static host. The browser fetches tiles and renders locally; no API keys or backend are required.

Pushes to `main` are verified by [CI](.github/workflows/ci.yml) and automatically deployed to GitHub Pages via [Deploy to GitHub Pages](.github/workflows/pages.yml).

## Credits

- Elevation and example imagery: [Mapterhorn and its contributing data providers](https://mapterhorn.com/attribution/), via [Source Cooperative](https://source.coop/mapterhorn/mapterhorn). The screenshots and example renders are generated by the app from these elevation tiles.
- Selection map: [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/), [PMTiles](https://github.com/protomaps/PMTiles) ([license](public/licenses/pmtiles.txt)), [OpenFreeMap](https://openfreemap.org/) and [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- Rendering and export: [Three.js](https://threejs.org/) (including STLExporter) and Garrett Johnson’s [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) and [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh). [Vite](https://vite.dev/) builds the app and writes bundled dependency notices to `dist/third-party-licenses.md`.
- Paper relief: [How to create Paper (Mario) Maps](https://geo.rocks/post/paper-maps/) by Dominik Weckmüller, with inspiration from Helen McKenzie and [Aerialod](https://ephtracy.github.io/index.html?page=aerialod) by Ephtracy.
