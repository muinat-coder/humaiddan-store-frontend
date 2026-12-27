import { DESTINATION_HUBS, LAGOS_HUB } from "@/data/nigeriaMapData";

const INTERSTATE_SCHEDULE = "Dispatched Tuesdays & Fridays only";
const LAGOS_SCHEDULE = "Monday–Friday, 9:00 AM–6:00 PM WAT";

// Guide estimates per order based on typical wholesale bundle weight from Abule Egba, Lagos.
// Exact rider / park waybill fees are always confirmed directly with the carrier before dispatch.
const STATE_RECORDS = [
  // Lagos
  { state: "Lagos", mapName: "Lagos", capital: "Ikeja", region: "Lagos Metro", mode: "Warehouse Pickup / Dispatch Rider", schedule: LAGOS_SCHEDULE, min: 2500, max: 5500, perExtra: 350, eta: "Same or next business day", isLagos: true },

  // South-West
  { state: "Ogun", mapName: "Ogun", capital: "Abeokuta", region: "South-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 3500, max: 5000, perExtra: 450, eta: "1–2 business days" },
  { state: "Oyo", mapName: "Oyo", capital: "Ibadan", region: "South-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 4000, max: 6000, perExtra: 500, eta: "1–2 business days" },
  { state: "Osun", mapName: "Osun", capital: "Osogbo", region: "South-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 4500, max: 6500, perExtra: 550, eta: "2–3 business days" },
  { state: "Ondo", mapName: "Ondo", capital: "Akure", region: "South-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 4500, max: 6500, perExtra: 550, eta: "2–3 business days" },
  { state: "Ekiti", mapName: "Ekiti", capital: "Ado-Ekiti", region: "South-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 4500, max: 6500, perExtra: 550, eta: "2–3 business days" },

  // South-East
  { state: "Anambra", mapName: "Anambra", capital: "Awka", region: "South-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5000, max: 7500, perExtra: 650, eta: "2–4 business days" },
  { state: "Enugu", mapName: "Enugu", capital: "Enugu", region: "South-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5000, max: 7500, perExtra: 650, eta: "2–4 business days" },
  { state: "Imo", mapName: "Imo", capital: "Owerri", region: "South-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5000, max: 7500, perExtra: 650, eta: "2–4 business days" },
  { state: "Abia", mapName: "Abia", capital: "Umuahia", region: "South-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5000, max: 7500, perExtra: 650, eta: "2–4 business days" },
  { state: "Ebonyi", mapName: "Ebonyi", capital: "Abakaliki", region: "South-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5500, max: 8000, perExtra: 700, eta: "3–4 business days" },

  // South-South
  { state: "Edo", mapName: "Edo", capital: "Benin City", region: "South-South", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 4500, max: 6500, perExtra: 600, eta: "2–3 business days" },
  { state: "Delta", mapName: "Delta", capital: "Asaba", region: "South-South", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5000, max: 7000, perExtra: 600, eta: "2–4 business days" },
  { state: "Rivers", mapName: "Rivers", capital: "Port Harcourt", region: "South-South", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5500, max: 8000, perExtra: 700, eta: "2–4 business days" },
  { state: "Bayelsa", mapName: "Bayelsa", capital: "Yenagoa", region: "South-South", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 6000, max: 8500, perExtra: 750, eta: "3–5 business days" },
  { state: "Akwa Ibom", mapName: "Akwa Ibom", capital: "Uyo", region: "South-South", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 6000, max: 8500, perExtra: 750, eta: "3–5 business days" },
  { state: "Cross River", mapName: "Cross River", capital: "Calabar", region: "South-South", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 6000, max: 9000, perExtra: 750, eta: "3–5 business days" },

  // North-Central & FCT
  { state: "Abuja (FCT)", mapName: "Abuja Federal Capital Territory", capital: "Abuja", region: "North-Central", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5500, max: 8500, perExtra: 700, eta: "2–4 business days" },
  { state: "Kwara", mapName: "Kwara", capital: "Ilorin", region: "North-Central", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 4500, max: 6500, perExtra: 550, eta: "2–3 business days" },
  { state: "Kogi", mapName: "Kogi", capital: "Lokoja", region: "North-Central", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5000, max: 7500, perExtra: 650, eta: "2–4 business days" },
  { state: "Niger", mapName: "Niger", capital: "Minna", region: "North-Central", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 5500, max: 8000, perExtra: 700, eta: "3–4 business days" },
  { state: "Nasarawa", mapName: "Nasarawa", capital: "Lafia", region: "North-Central", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 6000, max: 8500, perExtra: 750, eta: "3–5 business days" },
  { state: "Benue", mapName: "Benue", capital: "Makurdi", region: "North-Central", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 6000, max: 8500, perExtra: 750, eta: "3–5 business days" },
  { state: "Plateau", mapName: "Plateau", capital: "Jos", region: "North-Central", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 6500, max: 9500, perExtra: 800, eta: "3–5 business days" },

  // North-West
  { state: "Kaduna", mapName: "Kaduna", capital: "Kaduna", region: "North-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 6000, max: 9000, perExtra: 800, eta: "3–5 business days" },
  { state: "Kano", mapName: "Kano", capital: "Kano", region: "North-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 6500, max: 9500, perExtra: 800, eta: "3–5 business days" },
  { state: "Katsina", mapName: "Katsina", capital: "Katsina", region: "North-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 7000, max: 10000, perExtra: 850, eta: "4–6 business days" },
  { state: "Jigawa", mapName: "Jigawa", capital: "Dutse", region: "North-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 7000, max: 10000, perExtra: 850, eta: "4–6 business days" },
  { state: "Zamfara", mapName: "Zamfara", capital: "Gusau", region: "North-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 7000, max: 10500, perExtra: 850, eta: "4–6 business days" },
  { state: "Sokoto", mapName: "Sokoto", capital: "Sokoto", region: "North-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 7500, max: 11000, perExtra: 900, eta: "4–6 business days" },
  { state: "Kebbi", mapName: "Kebbi", capital: "Birnin Kebbi", region: "North-West", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 7500, max: 11000, perExtra: 900, eta: "4–6 business days" },

  // North-East
  { state: "Bauchi", mapName: "Bauchi", capital: "Bauchi", region: "North-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 7000, max: 10000, perExtra: 850, eta: "4–6 business days" },
  { state: "Gombe", mapName: "Gombe", capital: "Gombe", region: "North-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 7500, max: 10500, perExtra: 900, eta: "4–6 business days" },
  { state: "Taraba", mapName: "Taraba", capital: "Jalingo", region: "North-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 7500, max: 11000, perExtra: 900, eta: "4–6 business days" },
  { state: "Adamawa", mapName: "Adamawa", capital: "Yola", region: "North-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 8000, max: 11500, perExtra: 950, eta: "4–6 business days" },
  { state: "Yobe", mapName: "Yobe", capital: "Damaturu", region: "North-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 8000, max: 12000, perExtra: 950, eta: "5–6 business days" },
  { state: "Borno", mapName: "Borno", capital: "Maiduguri", region: "North-East", mode: "Interstate Park / Waybill", schedule: INTERSTATE_SCHEDULE, min: 8500, max: 12500, perExtra: 1000, eta: "5–6 business days" },
];

export const NIGERIA_STATE_SHIPPING = STATE_RECORDS;

export const REGION_ORDER = [
  "Lagos Metro",
  "South-West",
  "South-East",
  "South-South",
  "North-Central",
  "North-West",
  "North-East",
];

export const QUICK_STATES = [
  "Lagos",
  "Abuja (FCT)",
  "Rivers",
  "Oyo",
  "Kano",
  "Enugu",
];

export function getStateShippingByName(name) {
  return (
    STATE_RECORDS.find((entry) => entry.state === name || entry.mapName === name) ||
    STATE_RECORDS.find((entry) => entry.state === "Abuja (FCT)")
  );
}

export function estimateShippingCost(entry, bundleCount = 1) {
  const safeCount = Math.max(1, Math.min(50, Number(bundleCount) || 1));
  const extra = Math.max(0, safeCount - 1);
  // Slight volume scaling for larger multi-bundle sacks
  const extraCostMin = Math.round((extra * entry.perExtra * 0.75) / 100) * 100;
  const extraCostMax = Math.round((extra * entry.perExtra * 1.1) / 100) * 100;
  return {
    min: entry.min + extraCostMin,
    max: entry.max + extraCostMax,
    bundles: safeCount,
  };
}

// Compute accurate SVG marker coordinate from a state's polygon path, reusing calibrated hub coords where available.
export function getStatePinCoord(entry, svgPathD) {
  if (entry.isLagos) {
    return { x: LAGOS_HUB.x, y: LAGOS_HUB.y };
  }
  const hub = DESTINATION_HUBS.find((h) => h.state === entry.state);
  if (hub) {
    return { x: hub.x, y: hub.y };
  }
  const nums = svgPathD?.match(/-?\d+(\.\d+)?/g)?.map(Number) || [];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < nums.length - 1; i += 2) {
    const x = nums[i];
    const y = nums[i + 1];
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  if (!Number.isFinite(minX)) {
    return { x: 250, y: 250 };
  }
  return {
    x: Number(((minX + maxX) / 2).toFixed(1)),
    y: Number(((minY + maxY) / 2).toFixed(1)),
  };
}
