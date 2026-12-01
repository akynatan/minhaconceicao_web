import React, { useEffect, useRef } from "react";
import "leaflet/dist/leaflet.css";

import type { TrailGeoJson } from "../../types/Attraction";
import { bboxToLatLngBounds, isTrailBbox, toLatLng } from "../../utils/trail";
import { MapCanvas } from "./styles";

interface TrailPreviewMapProps {
  geoJson: TrailGeoJson;
}

const TrailPreviewMap: React.FC<TrailPreviewMapProps> = ({ geoJson }) => {
  const node = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let removed = false;
    let map: import("leaflet").Map | null = null;

    void import("leaflet").then((leaflet) => {
      if (removed || !node.current) return;
      const L = leaflet.default;

      map = L.map(node.current, { scrollWheelZoom: false });
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "&copy; OpenStreetMap",
      }).addTo(map);

      const points: [number, number][] = [];

      for (const feature of geoJson.features) {
        if (feature.geometry.type === "LineString") {
          const line = feature.geometry.coordinates.map(toLatLng);
          points.push(...line);
          L.polyline(line, { color: "#e4572e", weight: 4 }).addTo(map);
        } else if (feature.geometry.type === "Polygon") {
          const ring = (feature.geometry.coordinates[0] || []).map(toLatLng);
          points.push(...ring);
          L.polygon(ring, { color: "#007bff", weight: 2 }).addTo(map);
        } else if (feature.geometry.type === "Point") {
          const point = toLatLng(feature.geometry.coordinates);
          points.push(point);
          const marker = L.circleMarker(point, {
            radius: 5,
            color: "#ffffff",
            weight: 2,
            fillColor: "#007bff",
            fillOpacity: 1,
          }).addTo(map);
          if (feature.properties.name) {
            marker.bindTooltip(feature.properties.name);
          }
        }
      }

      const fit = () => {
        if (!map) return;
        map.invalidateSize();
        if (isTrailBbox(geoJson.bbox)) {
          map.fitBounds(bboxToLatLngBounds(geoJson.bbox), {
            padding: [20, 20],
          });
        } else if (points.length > 0) {
          map.fitBounds(L.latLngBounds(points), { padding: [20, 20] });
        }
      };

      fit();
      requestAnimationFrame(fit);
    });

    return () => {
      removed = true;
      map?.remove();
    };
  }, [geoJson]);

  return <MapCanvas ref={node} aria-label="Prévia do traçado da trilha" />;
};

export default TrailPreviewMap;
