# Paper Maps

A static terrain studio for turning a map selection into a path-traced PNG. The app uses plain JavaScript, MapLibre GL JS 6.17.0, PMTiles, and Three.js. No API keys or accounts are required.

## Run locally

Use Node.js 22.12+ (or 20.19+) and a recent browser with WebGPU and GPU acceleration enabled.

```sh
npm ci
npm run dev
```

Open the localhost URL Vite prints. For a production build and local preview, run `npm run build` followed by `npm run preview`. To deploy, upload the contents of `dist/` to any HTTPS static host. All terrain loading and rendering run in the browser.

1. Pan and zoom to the area, then drag a **Rectangle** or trace a **Free shape**. **Try the Tre Cime example** selects a small area in the Dolomites.
2. Open the **3D studio**. Drag to orbit, scroll to zoom, and right-drag to pan. On touchscreens use one finger to orbit and two to pan or zoom.
3. Adjust the surface, vertical scale, and sun. Enable **Cut paper strips** for recessed gaps that cast shadows. Set the pattern, spacing, gap width as a share of spacing, and depth as a share of local relief above the base.
4. Set the PNG size and samples per pixel, then click **Render & export PNG**. The export uses the current framing and starts a fresh render at the selected resolution. Higher settings take longer.

## Data and rendering

- The browser reads byte ranges from Mapterhorn's global and regional PMTiles archives on the [Source Cooperative mirror](https://source.coop/mapterhorn/mapterhorn). The map uses the global archive for hillshade. The renderer chooses a DEM zoom to match the mesh sampling density and uses regional archives above zoom 12. Mapterhorn's direct tile endpoint fills in where archive reads are unavailable, with coarser tiles used where needed.
- You can set `VITE_DEM_PMTILES` in `.env.local` to use a different Terrarium PMTiles archive. The URL must be same-origin or allow cross-origin range requests.
- The renderer samples a local Web Mercator grid with its horizontal scale adjusted at the center latitude. The free-shape boundary follows the grid at the mesh resolution. Selections must be between 5 m and 500 km across.
- The app uses the WebGPU backend of [three-gpu-pathtracer](https://github.com/gkjohnson/three-gpu-pathtracer) for progressive lighting, soft shadows from the sky, and indirect light. Natural colors are based on elevation. The render uses the DEM surface without satellite imagery.
- The cut geometry follows the approach in [How to create Paper (Mario) Maps](https://geo.rocks/post/paper-maps/), inspired by [Aerialod](https://ephtracy.github.io/index.html?page=aerialod).

Elevation source credits and licenses are listed by [Mapterhorn](https://mapterhorn.com/attribution/). The selection basemap uses [OpenFreeMap](https://openfreemap.org/) and OpenStreetMap data. Exports include Mapterhorn credit.
