import { workspaceHash } from './workspace-url.js';

const rectangle = (w, s, e, n) => [[w, n], [e, n], [e, s], [w, s]];
const camera = (x, y, z, targetY, zoom = 1) => [x, y, z, 0, targetY, 0, zoom, 7.1, 240];

export const examples = [
  {
    id: 'tre-cime', name: 'Tre Cime', style: 'Paper Mario · folded rows',
    mapView: [12.295, 46.626, 11.9, 0],
    ring: rectangle(12.25, 46.6, 12.34, 46.652),
    camera: camera(14, 15, 15, 1.1, 1.15),
    values: {
      paper: true, pattern: 'rows', spacing: 225, gap: 47, depth: 100, scale: 1.55,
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
      paper: true, pattern: 'columns', spacing: 250, gap: 38, depth: 82, scale: 1.7,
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
];

export function exampleWorkspace(hash) {
  const example = examples.find(({ id }) => hash === `#example=${id}`);
  if (!example) return null;
  return workspaceHash({ tool: 'pan', studio: true, panels: [], ...example });
}
