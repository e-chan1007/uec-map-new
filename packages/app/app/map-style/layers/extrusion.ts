import { UEC_MAP_SOURCE_ID } from "@uec-atlas/uec-map-sdk";
import type { FilterSpecification, LayerSpecification } from "maplibre-gl";
import { type ColorMode, getFillColorSpec } from "../theme/colors";
import { ZOOM_LEVELS } from "../theme/zoom";
import { FLOOR_AREA_FILTER } from "../utils/floorArea";
import { defineLayerFactory } from "../utils/layer";

const FLOOR_HEIGHT = 5;
const INITIAL_FLOOR_LEVEL = 1;

export const createExtrusionLayers = defineLayerFactory(
  (mode: ColorMode): LayerSpecification[] => [
    {
      id: "building-extrusion",
      type: "fill-extrusion",
      source: UEC_MAP_SOURCE_ID,
      minzoom: 0,
      maxzoom: ZOOM_LEVELS.BUILDING_DETAILS,
      layout: { visibility: "none" },
      filter: [
        "all",
        ["has", "floorLevel"],
        ["!=", ["get", "floorLevel"], "B1"],
      ] as FilterSpecification,
      paint: {
        "fill-extrusion-color": "#AAAAAA",
        "fill-extrusion-base": 0,
        "fill-extrusion-vertical-gradient": false,
        "fill-extrusion-height": 0,
      },
    },
    {
      id: "below-floor-extrusion",
      type: "fill-extrusion",
      source: UEC_MAP_SOURCE_ID,
      minzoom: ZOOM_LEVELS.BUILDING_DETAILS,
      layout: { visibility: "none" },
      filter: [
        "in",
        ["get", "floorLevel"],
        ["literal", []],
      ] as FilterSpecification,
      paint: {
        "fill-extrusion-color": "#AAAAAA",
        "fill-extrusion-base": 0,
        "fill-extrusion-vertical-gradient": false,
        "fill-extrusion-height": (INITIAL_FLOOR_LEVEL - 1) * FLOOR_HEIGHT,
      },
    },
    {
      id: "current-floor-extrusion",
      type: "fill-extrusion",
      source: UEC_MAP_SOURCE_ID,
      minzoom: ZOOM_LEVELS.BUILDING_DETAILS,
      layout: { visibility: "none" },
      filter: [
        "all",
        ["==", ["get", "floorLevel"], String(INITIAL_FLOOR_LEVEL)],
        FLOOR_AREA_FILTER,
      ] as FilterSpecification,
      paint: {
        "fill-extrusion-color": getFillColorSpec(mode),
        "fill-extrusion-base": (INITIAL_FLOOR_LEVEL - 1) * FLOOR_HEIGHT,
        "fill-extrusion-vertical-gradient": false,
        "fill-extrusion-height": INITIAL_FLOOR_LEVEL * FLOOR_HEIGHT,
      },
    },
  ],
);
