import { create } from "zustand";

export type BaseLayerId = "osm" | "satellite" | "terrain" | "dark";

interface MapLayerVisibility {
  provinces: boolean;
  districts: boolean;
  subdistricts: boolean;
  telemetryStations: boolean;
  floodExtents: boolean;
}

interface MapState {
  baseLayer: BaseLayerId;
  layers: MapLayerVisibility;
  activeEventId: string | null;
  setBaseLayer: (layer: BaseLayerId) => void;
  toggleLayer: (layer: keyof MapLayerVisibility) => void;
  setActiveEventId: (eventId: string | null) => void;
}

export const useMapStore = create<MapState>((set) => ({
  baseLayer: "osm",
  layers: {
    provinces: true,
    districts: false,
    subdistricts: false,
    telemetryStations: true,
    floodExtents: true,
  },
  activeEventId: null,
  setBaseLayer: (baseLayer) => set({ baseLayer }),
  toggleLayer: (layer) =>
    set((state) => ({ layers: { ...state.layers, [layer]: !state.layers[layer] } })),
  setActiveEventId: (activeEventId) => set({ activeEventId }),
}));
