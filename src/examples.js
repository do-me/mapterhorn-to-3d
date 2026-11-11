import { workspaceHash } from './workspace-url.js';

const rectangle = (w, s, e, n) => [[w, n], [e, n], [e, s], [w, s]];
const camera = (x, y, z, targetY, zoom = 1) => [x, y, z, 0, targetY, 0, zoom, 7.1, 240];

const paper = (pattern, spacing, depth = 100) => ({ paper: true, pattern, spacing, gap: 97, depth });

function scene(id, name, style, box, zoom, view, values, options = {}) {
  const [w, s, e, n] = box;
  return {
    id, name, style, mapView: [(w + e) / 2, (s + n) / 2, zoom, 0],
    ring: rectangle(...box), camera: camera(...view), values, ...options,
  };
}

export const examples = [
  {
    id: 'tre-cime', name: 'Tre Cime', style: 'Paper Mario · folded rows',
    mapView: [12.295, 46.626, 11.9, 0],
    ring: rectangle(12.25, 46.6, 12.34, 46.652),
    camera: camera(14, 15, 15, 1.1, 1.15),
    values: {
      ...paper('rows', 285), scale: 1.55,
      offset: 190, tint: '#ffd49d', background: '#32232f', azimuth: 295, elevation: 37,
      sunColor: '#ffcf9b', sunStrength: 3.6, skyColor: '#d9caff', skyStrength: 1.5,
    },
  },
  {
    id: 'bromo', name: 'Bromo', style: 'Paper Mario · cut columns',
    mapView: [112.958, -7.944, 12, 0],
    ring: rectangle(112.923, -7.975, 112.993, -7.913),
    camera: camera(-15, 18, 10, .8, 1.1),
    values: {
      ...paper('columns', 325, 94), scale: 1.7,
      offset: -90, tint: '#aff1e5', background: '#355b61', azimuth: 310, elevation: 44,
      sunStrength: 3.1, skyColor: '#c7ebff', skyStrength: 1.35,
    },
  },
  {
    id: 'fuji', name: 'Mount Fuji', style: 'Porcelain summit',
    mapView: [138.73, 35.361, 10.9, 0],
    ring: rectangle(138.626, 35.28, 138.832, 35.443),
    camera: camera(16, 12, 16, 1.15, 1.58),
    values: {
      surface: 'clay', scale: 2.3, offset: 900, meshCells: 240, background: '#a5bbc9',
      tint: '#f9f7ff', sunColor: '#fff1de', azimuth: 275, elevation: 26, sunStrength: 3.2,
      skyColor: '#b9d8ff', skyStrength: 1.7, projection: 'perspective', fov: 33,
    },
  },
  {
    id: 'grand-canyon', name: 'Grand Canyon', style: 'Terraced sandstone',
    mapView: [-112.116, 36.115, 10.5, 0],
    ring: rectangle(-112.239, 36.04, -111.993, 36.19),
    camera: camera(13, 19, 13, .55, 1.04),
    values: {
      surface: 'clay', scale: 2.6, offset: -110, heightStep: 95, meshCells: 240,
      tint: '#cb7953', background: '#f3d8ba', azimuth: 290, elevation: 25,
      sunColor: '#ffe0b5', sunStrength: 3.4, skyStrength: 1.45,
    },
  },
  {
    id: 'madeira', name: 'Madeira', style: 'Island silhouette',
    mapView: [-16.98, 32.755, 9.1, 0],
    ring: rectangle(-17.3, 32.57, -16.66, 32.9),
    camera: camera(5, 21, 12, .3, 1.38),
    values: {
      scale: 3.4, offset: 20, ground: false, background: '#152735', meshCells: 256,
      tint: '#d6f8c5', azimuth: 300, elevation: 22, sunColor: '#ffd38c', sunStrength: 4.3,
      skyColor: '#afd2ff', skyStrength: 1.7,
    },
  },
  {
    id: 'vestrahorn', name: 'Vestrahorn', style: 'Icelandic dusk',
    mapView: [-14.985, 64.262, 12, 0],
    ring: [[-15.076, 64.272], [-15.041, 64.307], [-14.963, 64.299], [-14.895, 64.271],
      [-14.937, 64.233], [-15.019, 64.233]],
    camera: camera(12, 8, 19, .75, 1.85),
    values: {
      surface: 'clay', scale: 1.65, offset: 24, meshCells: 248, tint: '#b3b4dc',
      ground: false, background: '#1b172c', azimuth: 262, elevation: 12, sunColor: '#ff946e',
      sunStrength: 4, skyColor: '#8aa9ff', skyStrength: 1.5, projection: 'perspective', fov: 34,
    },
  },
  {
    id: 'meteor-crater', name: 'Meteor Crater', style: 'Overhead impact bowl',
    mapView: [-111.022, 35.028, 13.7, 0],
    ring: [[-111.037, 35.033], [-111.028, 35.041], [-111.015, 35.041], [-111.006, 35.033],
      [-111.006, 35.022], [-111.015, 35.014], [-111.028, 35.014], [-111.037, 35.022]],
    camera: camera(0, 24, 3, .6, 1.08),
    values: {
      surface: 'clay', scale: 2.4, offset: -42, tint: '#cd9565', background: '#e8d6bd',
      azimuth: 305, elevation: 26, sunStrength: 3.3, sunColor: '#ffead1', skyStrength: 1.4,
      meshCells: 224, widthPx: 1400, heightPx: 1400,
    },
  },
  {
    id: 'yosemite', name: 'Yosemite Valley', style: 'Printable relief tile',
    mapView: [-119.591, 37.745, 11.7, 0],
    ring: rectangle(-119.662, 37.701, -119.52, 37.789),
    camera: camera(-11, 16, 17, .9, 1.08),
    panels: ['stl-settings'],
    values: {
      surface: 'clay', scale: 1.65, offset: -170, tint: '#c8d5bd', background: '#d1d8cf',
      meshCells: 256, azimuth: 260, elevation: 42, skyStrength: 1.5, stlSize: 180, stlBase: 2.5,
    },
  },
  scene('matterhorn', 'Matterhorn', 'Paper Mario · alpine silhouettes',
    [7.597, 45.934, 7.721, 46.013], 11.9, [14, 12, 19, 1.6, 1.16], {
      ...paper('rows', 420), scale: 1.6, offset: 230, meshCells: 256,
      tint: '#f8f0d8', background: '#243c53', azimuth: 215, elevation: 30,
      sunColor: '#ffd5ac', sunStrength: 4.1, skyColor: '#a2c9ff', skyStrength: 1.8,
    }),
  scene('zhangjiajie', 'Zhangjiajie', 'Paper Mario · jade fins',
    [110.392, 29.31, 110.491, 29.396], 11.9, [-11, 22, 11, .7, 1.12], {
      ...paper('columns', 340), scale: 3.2, offset: 125, meshCells: 240,
      tint: '#cce9ce', background: '#2e3c38', azimuth: 285, elevation: 41,
      sunColor: '#ffba9e', sunStrength: 3.5, skyColor: '#ccbbff', skyStrength: 1.9,
    }),
  scene('richat', 'Eye of the Sahara', 'Rings of ochre',
    [-11.69, 20.84, -11.10, 21.39], 9.1, [0, 24, 5, .22, 1.2], {
      surface: 'clay', scale: 10, offset: -28, meshCells: 320, tint: '#b98154',
      background: '#dcc2a5', azimuth: 305, elevation: 19, sunStrength: 4.3,
      sunColor: '#ffdaa0', skyStrength: 1.15,
    }, { ring: [[-11.53, 21.39], [-11.27, 21.39], [-11.10, 21.23], [-11.10, 21.01],
      [-11.27, 20.84], [-11.53, 20.84], [-11.69, 21.01], [-11.69, 21.23]] }),
  scene('sossusvlei', 'Sossusvlei', 'Copper dunes',
    [15.25, -24.797, 15.337, -24.71], 11.8, [5, 24, -4, .6, 1.02], {
      surface: 'clay', scale: 3.9, offset: -20, meshCells: 256, tint: '#d69056',
      background: '#3c2627', azimuth: 235, elevation: 15, sunStrength: 4,
      sunColor: '#ffc6a3', skyColor: '#cad2ff', skyStrength: 1.25,
    }),
  scene('santorini', 'Santorini', 'Aegean crescent',
    [25.31, 36.315, 25.502, 36.507], 10.6, [-5, 23, 7, .25, 1.24], {
      surface: 'clay', scale: 4.9, offset: 4, meshCells: 248, tint: '#e2ede9',
      ground: false, background: '#18465c', azimuth: 315, elevation: 34,
      sunColor: '#ffdfb5', sunStrength: 3.9, skyColor: '#c3dfff', skyStrength: 1.65,
    }),
  scene('lofoten', 'Lofoten', 'Arctic archipelago',
    [12.82, 67.87, 13.40, 68.125], 10.1, [10, 21, 9, .45, 1.25], {
      scale: 3.5, offset: 9, meshCells: 256, tint: '#ddf1ed',
      ground: false, background: '#203e48', azimuth: 315, elevation: 33,
      sunColor: '#ffe5c5', sunStrength: 4.2, skyColor: '#c8e3ff', skyStrength: 2.1,
    }),
  scene('milford-sound', 'Milford Sound', 'Carved fjord',
    [167.74, -44.744, 167.963, -44.56], 10.6, [-13, 16, -13, .8, 1.13], {
      scale: 2.3, offset: 8, meshCells: 248, tint: '#adcbc0',
      background: '#b2c2be', azimuth: 305, elevation: 40,
      sunColor: '#fff1cc', sunStrength: 3, skyColor: '#d2edff', skyStrength: 1.6,
    }),
  scene('roraima', 'Mount Roraima', 'Floating sandstone mesa',
    [-60.866, 5.097, -60.679, 5.243], 10.9, [13, 12, 16, .53, 1.28], {
      surface: 'clay', scale: 2.75, offset: 455, meshCells: 288, tint: '#bc776b',
      ground: false, background: '#2d222a', azimuth: 285, elevation: 26,
      sunColor: '#ffd7ab', sunStrength: 4, skyColor: '#cca8ed', skyStrength: 1.35,
    }),
  scene('machapuchare', 'Machapuchare', 'Himalayan sunrise',
    [83.838, 28.418, 84.045, 28.573], 10.8, [15, 9, 16, 1.25, 1.28], {
      scale: 1.55, offset: 2570, meshCells: 256, tint: '#e5efff',
      background: '#563753', azimuth: 120, elevation: 19,
      sunColor: '#ffb98f', sunStrength: 4.3, skyColor: '#9cb8ff', skyStrength: 1.6,
      projection: 'perspective', fov: 37,
    }),
  scene('denali', 'Denali', 'Polar porcelain',
    [-151.46, 62.95, -150.67, 63.21], 9.6, [-16, 15, 14, .8, 1.18], {
      surface: 'clay', scale: 2.25, offset: 290, meshCells: 280, tint: '#d1ebff',
      background: '#273e5d', azimuth: 245, elevation: 31,
      sunColor: '#ffebd9', sunStrength: 3.2, skyColor: '#bad7ff', skyStrength: 1.7,
    }),
  scene('torres-del-paine', 'Torres del Paine', 'Patagonian spires',
    [-73.219, -51.14, -72.889, -50.92], 10.4, [13, 13, 17, 1, 1.13], {
      scale: 2.35, offset: 350, meshCells: 272, tint: '#e0dfd0',
      background: '#465957', azimuth: 32, elevation: 29,
      sunColor: '#ffcda1', sunStrength: 4.1, skyColor: '#ced8ff', skyStrength: 1.55,
    }),
  scene('table-mountain', 'Table Mountain', 'Cape relief tile',
    [18.345, -34.035, 18.477, -33.915], 11.4, [-14, 17, 14, .55, 1.12], {
      surface: 'clay', scale: 2.25, offset: -95, meshCells: 256, tint: '#c8d2ac',
      background: '#e3e6cd', azimuth: 260, elevation: 34, sunStrength: 3.1,
      skyColor: '#e2f1ff', skyStrength: 1.4, stlSize: 120, stlBase: 3,
    }, { panels: ['stl-settings'] }),
  scene('crater-lake', 'Crater Lake', 'Indigo caldera',
    [-122.218, 42.875, -121.997, 43.019], 10.8, [5, 23, 6, .65, 1.13], {
      surface: 'clay', scale: 3.5, offset: 26, meshCells: 256, tint: '#b8b9ec',
      ground: false, background: '#242848', azimuth: 290, elevation: 35,
      sunColor: '#ffded0', sunStrength: 3.4, skyColor: '#a5baff', skyStrength: 1.65,
    }, { ring: [[-122.16, 43.014], [-122.06, 43.014], [-122.005, 42.979], [-122.005, 42.917],
      [-122.06, 42.875], [-122.16, 42.875], [-122.215, 42.917], [-122.215, 42.979]] }),
  scene('kilauea', 'Kīlauea', 'Obsidian caldera',
    [-155.327, 19.369, -155.225, 19.459], 11.8, [7, 23, -5, .65, 1.01], {
      surface: 'clay', scale: 5, offset: -55, meshCells: 288, tint: '#877889',
      background: '#2e2333', azimuth: 280, elevation: 22,
      sunColor: '#ff9677', sunStrength: 5, skyColor: '#aec4ff', skyStrength: 2,
    }),
  scene('mount-st-helens', 'Mount St. Helens', 'Open volcanic scar',
    [-122.279, 46.135, -122.084, 46.283], 10.9, [10, 19, -14, .8, 1.2], {
      surface: 'clay', scale: 2.2, offset: 320, meshCells: 256, tint: '#a8c9ba',
      background: '#3a4444', azimuth: 320, elevation: 33,
      sunColor: '#ffe2bc', sunStrength: 3.8, skyColor: '#b7d5ff', skyStrength: 1.6,
    }),
  scene('bryce-canyon', 'Bryce Canyon', 'Rose amphitheatre',
    [-112.193, 37.585, -112.126, 37.656], 12.4, [15, 16, 10, .7, 1.13], {
      surface: 'clay', scale: 2.8, offset: -32, meshCells: 288, tint: '#e5a184',
      background: '#ecd0bb', azimuth: 92, elevation: 27,
      sunColor: '#ffcbab', sunStrength: 3.7, skyColor: '#e4e2ff', skyStrength: 1.35,
    }),
  scene('monument-valley', 'Monument Valley', 'Terracotta buttes',
    [-110.165, 36.935, -110.030, 37.050], 11.4, [15, 10, 15, .55, 1.12], {
      surface: 'clay', scale: 3.9, offset: 78, meshCells: 248, tint: '#c9744c',
      background: '#d9a588', azimuth: 255, elevation: 27,
      sunColor: '#ffc58e', sunStrength: 4.5, skyColor: '#c6c9ff', skyStrength: 1.6,
      projection: 'perspective', fov: 39,
    }),
  scene('horseshoe-bend', 'Horseshoe Bend', 'Sandstone river loop',
    [-111.538, 36.863, -111.495, 36.895], 13.2, [0, 24, 2, .5, 1.11], {
      surface: 'clay', scale: 1.8, offset: 12, meshCells: 288, tint: '#d59482',
      background: '#ead3c1', azimuth: 295, elevation: 39,
      sunColor: '#ffdbac', sunStrength: 4.1, skyStrength: 1.5,
    }, { ring: [[-111.538, 36.884], [-111.52, 36.895], [-111.503, 36.892], [-111.495, 36.877],
      [-111.506, 36.863], [-111.525, 36.864], [-111.537, 36.873]] }),
  scene('perito-moreno', 'Perito Moreno', 'Glacier in cyan',
    [-73.205, -50.552, -72.969, -50.397], 10.8, [11, 22, 7, .6, 1.07], {
      surface: 'clay', scale: 2.2, offset: 12, meshCells: 256, tint: '#a8dbe5',
      background: '#2c5967', azimuth: 270, elevation: 35,
      sunColor: '#fdf1dc', sunStrength: 3.55, skyColor: '#c2d9ff', skyStrength: 1.7,
    }),
  scene('aletsch', 'Aletsch Glacier', 'Alpine contour steps',
    [7.967, 46.394, 8.155, 46.528], 11, [-9, 22, 11, .65, .98], {
      surface: 'clay', scale: 1.8, offset: 55, meshCells: 280, heightStep: 125,
      tint: '#91b8ca', background: '#ccd8e1', azimuth: 310, elevation: 24,
      sunColor: '#fff2d2', sunStrength: 3.3, skyColor: '#bed7ff', skyStrength: 1.5,
    }),
  scene('blyde-river', 'Blyde River Canyon', 'Jade escarpment',
    [30.746, -24.637, 30.866, -24.515], 11.35, [13, 19, 11, .7, 1.13], {
      scale: 2.65, offset: 120, meshCells: 256, tint: '#bbddae', background: '#333d36',
      azimuth: 300, elevation: 23, sunColor: '#ffe2a1', sunStrength: 4.1,
      skyColor: '#bbd8ff', skyStrength: 1.5,
    }),
  scene('bora-bora', 'Bora Bora', 'Lagoon silhouette',
    [-151.814, -16.554, -151.681, -16.438], 11.4, [7, 22, 10, .5, 1.32], {
      surface: 'clay', scale: 3.65, offset: .8, meshCells: 300, tint: '#d9f3d0',
      ground: false, background: '#167478', azimuth: 265, elevation: 35,
      sunColor: '#fff0b9', sunStrength: 3.6, skyColor: '#bcf2ff', skyStrength: 1.5,
    }),
];

export function exampleWorkspace(hash) {
  const example = examples.find(({ id }) => hash === `#example=${id}`);
  if (!example) return null;
  return workspaceHash({ tool: 'pan', studio: true, panels: [], ...example });
}
