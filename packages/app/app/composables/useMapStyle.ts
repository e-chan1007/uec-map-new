import { buildMapStyle } from "@uec-atlas/uec-map-sdk";
import type { FilterSpecification, Map as MaplibreMap } from "maplibre-gl";
import type { Ref } from "vue";
import { createEntrancesLayers } from "~/map-style/layers/entrances";
import { createSelectedObjectLayers } from "~/map-style/layers/selectedObject";
import type { ColorMode } from "~/map-style/theme/colors";
import {
  createAreaLabelLayers,
  createAreaLayers,
} from "../map-style/layers/areas";
import {
  createBuildingDetailIconLayers,
  createBuildingIconLayers,
  createBuildingLayers,
} from "../map-style/layers/buildings";
import { createExtrusionLayers } from "../map-style/layers/extrusion";
import {
  createFloorIconLayers,
  createFloorLayers,
  makeFloorIconFilters,
} from "../map-style/layers/floors";
import { createGateLayers } from "../map-style/layers/gates";
import { createOsmLayers } from "../map-style/layers/osm";
import { createPathLayers } from "../map-style/layers/paths";
import { FLOOR_AREA_FILTER } from "../map-style/utils/floorArea";

const EMPTY_FEATURE_COLLECTION: GeoJSON.FeatureCollection = {
  type: "FeatureCollection",
  features: [],
};

const FLOOR_HEIGHT = 5;

const toFloorNumber = (floorLevel: string) =>
  floorLevel.startsWith("B")
    ? -Number(floorLevel.slice(1))
    : Number(floorLevel);

const getBelowFloorLabels = (currentLevel: number): string[] => {
  const labels: string[] = [];
  for (let level = 1; level < currentLevel; level++) {
    labels.push(`${level}`);
  }
  return labels;
};

export const useStaticMapStyle = (isDesktop: Ref<boolean>) => {
  const { language } = useLanguage();
  const colorMode = useColorMode();

  return computed(() => {
    const mode = colorMode.value as ColorMode;

    return buildMapStyle(EMPTY_FEATURE_COLLECTION, {
      version: 8,
      sources: {
        osm: {
          type: "vector",
          tiles: ["https://tile.openstreetmap.jp/data/planet/{z}/{x}/{y}.pbf"],
          minzoom: 0,
          maxzoom: 14,
          attribution: "&copy; OpenStreetMap contributors",
        },
        paths: {
          type: "geojson",
          data: EMPTY_FEATURE_COLLECTION,
        },
        buildingCentroids: {
          type: "geojson",
          data: EMPTY_FEATURE_COLLECTION,
        },
        floorCentroids: {
          type: "geojson",
          data: EMPTY_FEATURE_COLLECTION,
        },
        pathFindResult: {
          type: "geojson",
          data: EMPTY_FEATURE_COLLECTION,
        },
        selectedObject: {
          type: "geojson",
          data: {
            type: "Feature",
            geometry: { type: "Polygon", coordinates: [] },
            properties: {},
          },
        },
      },
      layers: [
        {
          id: "background",
          type: "background",
          paint: {
            "background-color": mode === "dark" ? "#0B0B1A" : "#FFFFFF",
          },
        },
        ...createOsmLayers(mode),
        ...createAreaLayers(mode),
        ...createPathLayers(mode),
        ...createBuildingLayers(mode),
        ...createFloorLayers(mode),
        ...createEntrancesLayers(mode),
        ...createExtrusionLayers(mode),
        ...createSelectedObjectLayers(mode),
        ...createAreaLabelLayers(language.value, mode),
        ...createBuildingDetailIconLayers(language.value, mode),
        ...createGateLayers(language.value, mode, isDesktop.value),
        ...createBuildingIconLayers(language.value, mode, isDesktop.value),
        ...createFloorIconLayers(language.value, mode, isDesktop.value),
      ],
    });
  });
};

const syncSelectedObject = (
  map: MaplibreMap,
  obj: ReturnType<typeof useMapState>["selectedObject"]["value"],
) => {
  const source = map.getSource("selectedObject") as
    | { setData: (data: unknown) => void }
    | undefined;
  source?.setData({
    type: "Feature",
    geometry: obj ? obj.geometry : { type: "Polygon", coordinates: [] },
    properties: {},
  });
};

export const useDynamicMapUpdater = (
  map: Ref<MaplibreMap | undefined>,
  shouldUseExtrusion: Ref<boolean>,
) => {
  const { floor, selectedObject, pathFindResult } = useMapState();
  const { geojson, paths, buildingCentroids, floorCentroids, typeMap } =
    useSpatialEntries();

  const setSourceData = (id: string, data: unknown) => {
    const source = map.value?.getSource(id) as
      | { setData: (data: unknown) => void }
      | undefined;
    source?.setData(data);
  };

  const syncSpatialData = () => {
    if (!map.value?.getSource("uec-map")) return;
    setSourceData("uec-map", geojson.value);
    setSourceData("paths", paths.value);
    setSourceData("buildingCentroids", {
      type: "FeatureCollection",
      features: buildingCentroids.value,
    });
    setSourceData("floorCentroids", {
      type: "FeatureCollection",
      features: floorCentroids.value,
    });

    const maxFloor = Math.max(
      0,
      ...(typeMap.value.Storey ?? []).map((s) =>
        toFloorNumber(s.properties.floorLevel as string),
      ),
    );
    map.value.setPaintProperty(
      "building-extrusion",
      "fill-extrusion-height",
      maxFloor * FLOOR_HEIGHT,
    );
  };

  const syncFloor = () => {
    if (!map.value) return;
    const newFloor = floor.value;

    const floorsFilter: FilterSpecification = [
      "all",
      ["==", ["get", "floorLevel"], newFloor.label],
      FLOOR_AREA_FILTER,
    ];
    const { floorIconFilter, floorIconLabelFilter } = makeFloorIconFilters(
      newFloor.label,
    );

    map.value.setFilter("floors", floorsFilter);
    map.value.setFilter("floors-icon-shadow", floorIconFilter);
    map.value.setFilter("floors-icon-background", floorIconFilter);
    map.value.setFilter("floors-text-symbol", floorIconLabelFilter);
    map.value.setFilter("floors-alt-label", floorIconLabelFilter);
    map.value.setFilter("floors-icon-symbol", floorIconFilter);

    const extrusionFilter: FilterSpecification = [
      "all",
      ["==", ["get", "floorLevel"], newFloor.label],
      FLOOR_AREA_FILTER,
    ];

    map.value.setFilter("current-floor-extrusion", extrusionFilter);
    map.value.setPaintProperty(
      "current-floor-extrusion",
      "fill-extrusion-base",
      (newFloor.level - 1) * FLOOR_HEIGHT,
    );
    map.value.setPaintProperty(
      "current-floor-extrusion",
      "fill-extrusion-height",
      newFloor.level * FLOOR_HEIGHT,
    );

    const belowFloorLabels = getBelowFloorLabels(newFloor.level);
    const belowFloorFilter: FilterSpecification = [
      "in",
      ["get", "floorLevel"],
      ["literal", belowFloorLabels],
    ];
    map.value.setFilter("below-floor-extrusion", belowFloorFilter);
    map.value.setPaintProperty(
      "below-floor-extrusion",
      "fill-extrusion-height",
      Math.max(0, (newFloor.level - 1) * FLOOR_HEIGHT),
    );
  };

  const syncExtrusion = () => {
    if (!map.value) return;
    const useExtrusion = shouldUseExtrusion.value;
    const visibility = useExtrusion ? "visible" : "none";
    const reverseVisibility = useExtrusion ? "none" : "visible";

    map.value.setLayoutProperty(
      "current-floor-extrusion",
      "visibility",
      visibility,
    );
    map.value.setLayoutProperty("building-extrusion", "visibility", visibility);
    map.value.setLayoutProperty(
      "below-floor-extrusion",
      "visibility",
      visibility,
    );

    map.value.setLayoutProperty("floors", "visibility", reverseVisibility);
    map.value.setLayoutProperty(
      "floors-icon-shadow",
      "visibility",
      reverseVisibility,
    );
    map.value.setLayoutProperty(
      "floors-icon-background",
      "visibility",
      reverseVisibility,
    );
    map.value.setLayoutProperty(
      "floors-text-symbol",
      "visibility",
      reverseVisibility,
    );
    map.value.setLayoutProperty(
      "floors-alt-label",
      "visibility",
      reverseVisibility,
    );
    map.value.setLayoutProperty(
      "floors-icon-symbol",
      "visibility",
      reverseVisibility,
    );
  };

  const syncPathFindResult = () => {
    if (!map.value) return;
    setSourceData("pathFindResult", {
      type: "FeatureCollection",
      features: pathFindResult.value ? [pathFindResult.value] : [],
    });
  };

  const syncAll = () => {
    if (!map.value) return;
    syncSpatialData();
    syncFloor();
    syncExtrusion();
    if (selectedObject.value)
      syncSelectedObject(map.value, selectedObject.value);
    if (pathFindResult.value) syncPathFindResult();
  };

  // 静的スタイルは colorMode/language/isDesktop の変更で setStyle され、
  // geojson source が空に戻るため、style.load のたびに動的状態を再適用する。
  watch(
    map,
    (mapValue) => {
      if (!mapValue) return;
      mapValue.on("style.load", syncAll);
      if (mapValue.isStyleLoaded()) syncAll();
    },
    { immediate: true },
  );

  watch([geojson, paths, buildingCentroids, floorCentroids], syncSpatialData, {
    immediate: true,
  });

  watch(
    () => selectedObject.value,
    (obj) => {
      if (!map.value?.getSource("selectedObject")) return;
      syncSelectedObject(map.value, obj);
    },
    { deep: true },
  );

  watch(
    () => pathFindResult.value,
    () => {
      if (map.value?.getSource("pathFindResult")) syncPathFindResult();
    },
    { deep: true },
  );

  watch(
    () => floor.value,
    () => {
      if (map.value?.getLayer("floors")) syncFloor();
    },
    { deep: true },
  );

  watch(
    () => shouldUseExtrusion.value,
    () => {
      if (map.value?.getLayer("building-extrusion")) syncExtrusion();
    },
  );
};
