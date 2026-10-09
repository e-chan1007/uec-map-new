import type { ExpressionSpecification } from "maplibre-gl";

export const FLOOR_AREA_TYPES = [
  "Structure",
  "Passage",
  "Facility",
  "Room",
  "Classroom",
  "PracticeRoom",
  "ResearchLaboratory",
  "Restroom",
  "RoomSubZone",
] as const;

export const FLOOR_AREA_FILTER = [
  "in",
  ["get", "type"],
  ["literal", [...FLOOR_AREA_TYPES]],
] as unknown as ExpressionSpecification;
