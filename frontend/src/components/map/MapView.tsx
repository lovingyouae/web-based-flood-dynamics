import { LeafletMapView } from "@/components/map/adapters/LeafletMapView";
import type { MapViewProps } from "@/components/map/types";

/**
 * Entry point used by pages. Currently renders the Leaflet adapter; swapping
 * to a MapLibre GL implementation later only requires adding a new adapter
 * component that accepts MapViewProps and changing the import below.
 */
export function MapView(props: MapViewProps) {
  return <LeafletMapView {...props} />;
}
