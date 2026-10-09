import { UEC_MAP_SOURCE_ID } from "@uec-atlas/uec-map-sdk";
import type { FilterSpecification, LayerSpecification } from "maplibre-gl";
import {
  type ColorMode,
  getFillColorSpec,
  getFloorIconBgSpec,
} from "../theme/colors";
import {
  FLOOR_ICON_SPEC,
  smallIcon,
  smallIconScale,
  smallLabel,
} from "../theme/icons";
import { ZOOM_LEVELS } from "../theme/zoom";
import { FLOOR_AREA_FILTER } from "../utils/floorArea";
import { altNameField, nameField } from "../utils/lang";
import { defineLayerFactory } from "../utils/layer";

export const createFloorLayers = defineLayerFactory((mode: ColorMode) => {
  const initialFloor = new FloorLevel(1);

  return [
    {
      id: "floors",
      type: "fill",
      source: UEC_MAP_SOURCE_ID,
      minzoom: ZOOM_LEVELS.BUILDING_DETAILS,
      filter: [
        "all",
        ["==", ["get", "floorLevel"], initialFloor.label],
        FLOOR_AREA_FILTER,
      ],
      layout: { visibility: "visible" },
      paint: {
        "fill-color": getFillColorSpec(mode),
        "fill-outline-color": "#232323",
      },
    },
  ];
});

export const makeFloorIconFilters = (floorLabel: string) => {
  const floorIconFilter: FilterSpecification = [
    "all",
    ["==", ["get", "floorLevel"], floorLabel],
    [
      "!",
      [
        "all",
        ["in", ["get", "type"], ["literal", ["Room", "RoomSubZone"]]],
        ["!", ["has", "usage"]],
      ],
    ],
    [
      "!",
      [
        "all",
        ["==", ["get", "type"], "Passage"],
        ["==", ["get", "category"], "corridor"],
      ],
    ],
  ];

  const floorIconLabelFilter: FilterSpecification = [
    ...floorIconFilter,
    ["!=", ["get", "type"], "Passage"],
  ];

  return { floorIconFilter, floorIconLabelFilter };
};

export const createFloorIconLayers = defineLayerFactory(
  (
    language: string,
    mode: ColorMode,
    isDesktop = true,
  ): LayerSpecification[] => {
    const initialFloor = new FloorLevel(1);
    const FLOOR_BG = getFloorIconBgSpec(mode);

    const { floorIconFilter, floorIconLabelFilter } = makeFloorIconFilters(
      initialFloor.label,
    );

    return [
      {
        id: "floors-icon-shadow",
        type: "circle",
        source: "floorCentroids",
        minzoom: ZOOM_LEVELS.BUILDING_DETAILS,
        filter: floorIconFilter,
        paint: {
          "circle-radius": smallIcon(isDesktop) + 2,
          "circle-blur": 0.7,
          "circle-color": "#000000AA",
          "circle-translate": [0, 2],
        },
      },
      {
        id: "floors-icon-background",
        type: "circle",
        source: "floorCentroids",
        minzoom: ZOOM_LEVELS.BUILDING_DETAILS,
        filter: floorIconFilter,
        paint: {
          "circle-radius": smallIcon(isDesktop) + 2,
          "circle-color": FLOOR_BG,
          "circle-stroke-color": mode === "dark" ? "#CCCCCC" : "#FFFFFF",
          "circle-stroke-width": 2,
        },
      },
      {
        id: "floors-text-symbol",
        type: "symbol",
        source: "floorCentroids",
        minzoom: ZOOM_LEVELS.BUILDING_DETAILS,
        filter: floorIconLabelFilter,
        layout: {
          "text-padding": 0,
          "text-field": nameField(language),
          "text-size": smallLabel(isDesktop),
          "text-max-width": 16,
          "text-offset": [0, 2],
          "text-allow-overlap": false,
        },
        paint: {
          "text-color": mode === "dark" ? "#FFFFFF" : "#000000",
          "text-halo-color": mode === "dark" ? "#000000" : "#FFFFFF",
          "text-halo-width": 1,
        },
      },
      {
        id: "floors-alt-label",
        type: "symbol",
        source: "floorCentroids",
        minzoom: ZOOM_LEVELS.BUILDING_DETAILS,
        filter: floorIconLabelFilter,
        layout: {
          "text-padding": 0,
          "text-field": altNameField(language),
          "text-size": smallLabel(isDesktop),
          "text-anchor": "top",
          "text-offset": [0, 2.75],
          "text-allow-overlap": false,
        },
        paint: {
          "text-color": mode === "dark" ? "#FFFFFF" : "#000000",
          "text-halo-color": mode === "dark" ? "#000000" : "#FFFFFF",
          "text-halo-width": 1,
        },
      },
      {
        id: "floors-icon-symbol",
        type: "symbol",
        source: "floorCentroids",
        minzoom: ZOOM_LEVELS.BUILDING_DETAILS,
        filter: floorIconFilter,
        layout: {
          "icon-image": FLOOR_ICON_SPEC,
          "icon-size": smallIconScale(isDesktop),
          "icon-padding": 0,
          "icon-allow-overlap": true,
          "icon-ignore-placement": false,
          "icon-optional": false,
        },
        paint: {
          "icon-color": "#FFFFFF",
        },
      },
    ] as unknown as LayerSpecification[];
  },
);
