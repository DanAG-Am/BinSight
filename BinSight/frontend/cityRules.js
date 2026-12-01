/**
 * City-specific recycling rule overrides.
 * Each entry can override the category for specific item keywords.
 * Keys are lowercase item name substrings to match against.
 */
const CITY_RULES = {
  default: {
    name: "Generic (worldwide)",
    overrides: {},
    notes: [],
  },

  nyc: {
    name: "New York City",
    overrides: {
      "plastic bag":   { category: "Landfill", note: "NYC does not accept plastic bags in curbside recycling. Drop off at supermarket collection bins." },
      "pizza box":     { category: "Landfill", note: "Greasy pizza boxes are not accepted in NYC recycling." },
      "styrofoam":     { category: "Landfill", note: "Styrofoam (EPS foam) is not recyclable in NYC curbside." },
      "coffee cup":    { category: "Landfill", note: "NYC does not recycle paper coffee cups due to plastic lining." },
      "glass":         { category: "Recycle",  note: "Glass is accepted in NYC curbside recycling (rinse first)." },
    },
    notes: [
      "NYC accepts metal, glass, plastic bottles/jugs, and paper/cardboard.",
      "No plastic bags, foam, or greasy food containers.",
    ],
  },

  seattle: {
    name: "Seattle",
    overrides: {
      "plastic bag":   { category: "Recycle",  note: "Seattle accepts clean, dry plastic bags — tie them together in one bag before recycling." },
      "pizza box":     { category: "Compost",  note: "Seattle accepts greasy pizza boxes in the food/yard waste bin." },
      "food scrap":    { category: "Compost",  note: "Seattle requires food scraps in the green compost bin." },
      "coffee ground": { category: "Compost",  note: "Coffee grounds go in the compost bin in Seattle." },
    },
    notes: [
      "Seattle has mandatory composting — food scraps must go in the green bin.",
      "Clean plastic bags accepted when bundled.",
    ],
  },

  london: {
    name: "London",
    overrides: {
      "nappy":         { category: "Landfill", note: "Nappies (diapers) are not recyclable anywhere in London." },
      "black plastic": { category: "Landfill", note: "Black plastic is not detectable by sorting machines and goes to landfill." },
      "glass":         { category: "Recycle",  note: "Glass goes in the glass bank / bottle bank, not the household recycling bin in most London boroughs." },
      "pizza box":     { category: "Landfill", note: "Greasy pizza boxes are not accepted in most London borough recycling." },
    },
    notes: [
      "Rules vary by London borough — these are the most common restrictions.",
      "Glass often requires a bottle bank drop-off rather than curbside collection.",
    ],
  },

  toronto: {
    name: "Toronto",
    overrides: {
      "pizza box":     { category: "Recycle",  note: "Toronto accepts pizza boxes (remove food scraps first)." },
      "plastic bag":   { category: "Landfill", note: "Plastic bags are not accepted in Toronto blue bin — take to store drop-off." },
      "coffee cup":    { category: "Recycle",  note: "Toronto accepts paper coffee cups in the blue bin (remove lid)." },
      "styrofoam":     { category: "Landfill", note: "Styrofoam is not accepted in Toronto curbside recycling." },
    },
    notes: [
      "Toronto uses a blue bin (recycling) and green bin (organics) system.",
      "Most food packaging is accepted if clean.",
    ],
  },

  sydney: {
    name: "Sydney",
    overrides: {
      "plastic bag":   { category: "Recycle",  note: "REDcycle soft plastic drop-off is available at most supermarkets in Sydney." },
      "glass":         { category: "Recycle",  note: "Glass is accepted in Sydney yellow-lid recycling bin." },
      "food scrap":    { category: "Compost",  note: "Many Sydney councils provide green organics bins — check your council." },
      "pizza box":     { category: "Recycle",  note: "Sydney accepts clean pizza boxes in the recycling bin." },
    },
    notes: [
      "Yellow-lid bin: glass, paper, cardboard, rigid plastics, metals.",
      "Soft plastics via REDcycle at Woolworths/Coles.",
    ],
  },
};

/**
 * Apply city rule overrides to a classification result.
 * Returns the (potentially modified) result with an added cityNote field.
 */
function applyCityRules(result, cityKey) {
  const city = CITY_RULES[cityKey] || CITY_RULES.default;
  const itemLower = (result.item || "").toLowerCase();

  for (const [keyword, rule] of Object.entries(city.overrides)) {
    if (itemLower.includes(keyword)) {
      return {
        ...result,
        category: rule.category,
        cityNote: `📍 ${city.name}: ${rule.note}`,
      };
    }
  }

  return { ...result, cityNote: null };
}
