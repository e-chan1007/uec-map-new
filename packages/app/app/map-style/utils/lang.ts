import type { ExpressionSpecification } from "maplibre-gl";

export function withLanguageSuffixFactory(language: string) {
  return (base: string) => (language === "en" ? `${base}:en` : base);
}

function getAltLanguage(language: string) {
  return language === "en" ? "ja" : "en";
}

export function nameField(language: string) {
  return [
    "coalesce",
    ["get", language, ["get", "name"]],
    ["get", getAltLanguage(language), ["get", "name"]],
  ] as const satisfies ExpressionSpecification;
}

function firstAltName(language: string) {
  const altNames = [
    "coalesce",
    [
      "get",
      language,
      ["coalesce", ["get", "alternateName"], ["literal", {}]],
    ],
    ["literal", []],
  ] as const satisfies ExpressionSpecification;

  return [
    "case",
    [">", ["length", altNames], 0],
    ["at", 0, altNames],
    "",
  ] as const satisfies ExpressionSpecification;
}

export function altNameField(language: string) {
  return [
    "to-string",
    [
      "coalesce",
      firstAltName(language),
      firstAltName(getAltLanguage(language)),
    ],
  ] as const satisfies ExpressionSpecification;
}
