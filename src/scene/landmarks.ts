import { LAYOUT } from "./math";

export interface LandmarkDef {
  id: string;
  title: string;
  subtitle: string;
  lore: string;
  /** World-space position of the glowing discovery marker relative to main island group */
  anchor: [number, number, number];
  /** Curated camera position relative to island group */
  cameraPos: [number, number, number];
  /** Curated orbit target relative to island group */
  cameraTarget: [number, number, number];
  accentHex: string;
}

export const LANDMARKS: LandmarkDef[] = [
  {
    id: "heartwood",
    title: "Heartwood Sanctuary",
    subtitle: "The Crown Plateau",
    lore: "An ancient sky-bough anchored in carved sandstone, holding warm spirit lanterns that stir before the wind.",
    anchor: [LAYOUT.sanctuaryCenter.x, 5.4, LAYOUT.sanctuaryCenter.z],
    cameraPos: [4.8, 7.6, 8.6],
    cameraTarget: [LAYOUT.sanctuaryCenter.x, 4.9, LAYOUT.sanctuaryCenter.z],
    accentHex: "#f6c96b",
  },
  {
    id: "observatory",
    title: "Sunstone Observatory",
    subtitle: "West Ridge",
    lore: "A clay-roofed windmill tower where rotating brass rings chart the drift of clouds across shifting skies.",
    anchor: [LAYOUT.observatoryCenter.x, 5.6, LAYOUT.observatoryCenter.z],
    cameraPos: [-13.2, 6.2, 7.4],
    cameraTarget: [LAYOUT.observatoryCenter.x, 4.5, LAYOUT.observatoryCenter.z],
    accentHex: "#e88b5a",
  },
  {
    id: "cascade",
    title: "Spirit Spring & Cascade",
    subtitle: "South-East Cliff",
    lore: "A mossy basin fed by sky-dew, winding through smooth river stones before spilling into the drifting cloud sea.",
    anchor: [3.2, 2.0, 5.2],
    cameraPos: [10.6, 3.8, 16.5],
    cameraTarget: [3.1, -0.4, 7.2],
    accentHex: "#6de4e0",
  },
  {
    id: "bridge",
    title: "Lantern Crossing",
    subtitle: "East Chasm & Islet",
    lore: "A timber catenary bridge draped in paper lanterns, linking Animaria to the quiet blossom shrine beyond the gap.",
    anchor: [14.6, 2.5, 0.65],
    cameraPos: [17.4, 5.4, 13.8],
    cameraTarget: [15.4, 1.4, 0.75],
    accentHex: "#f49cb8",
  },
  {
    id: "shrine",
    title: "Whispering Shrine",
    subtitle: "South-West Alcove",
    lore: "Weathered crescent stones guarding three levitating runes that hum softly whenever someone listens closely.",
    anchor: [LAYOUT.shrineCenter.x, 2.8, LAYOUT.shrineCenter.z],
    cameraPos: [-10.2, 3.8, 12.8],
    cameraTarget: [LAYOUT.shrineCenter.x, 1.9, LAYOUT.shrineCenter.z],
    accentHex: "#9de6ff",
  },
  {
    id: "under_core",
    title: "The Levitation Core",
    subtitle: "Under-Heart Cavern",
    lore: "Hidden beneath twisting roots and turquoise crystal spires spins the brass astrolabe keeping Animaria aloft.",
    anchor: [0, -6.1, 0],
    cameraPos: [9.0, -8.8, 12.2],
    cameraTarget: [0, -5.9, 0],
    accentHex: "#5ef2d6",
  },
];

export const DEFAULT_CAMERA = {
  pos: [21.5, 11.4, 29.8] as [number, number, number],
  target: [2.2, 0.8, 0.4] as [number, number, number],
};
