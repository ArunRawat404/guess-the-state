export const STATES: Record<string, string> = {
  AP: "Andhra Pradesh", AR: "Arunachal Pradesh", AS: "Assam", BR: "Bihar", CG: "Chhattisgarh", GA: "Goa", GJ: "Gujarat",
  HR: "Haryana", HP: "Himachal Pradesh", JH: "Jharkhand", KA: "Karnataka", KL: "Kerala", MP: "Madhya Pradesh", MH: "Maharashtra",
  MN: "Manipur", ML: "Meghalaya", MZ: "Mizoram", NL: "Nagaland", OD: "Odisha", PB: "Punjab", RJ: "Rajasthan", SK: "Sikkim",
  TN: "Tamil Nadu", TG: "Telangana", TR: "Tripura", UP: "Uttar Pradesh", UK: "Uttarakhand", WB: "West Bengal",
  AN: "Andaman & Nicobar", CH: "Chandigarh", DN: "Dadra, Daman & Diu", DL: "Delhi", JK: "Jammu & Kashmir",
  LA: "Ladakh", LD: "Lakshadweep", PY: "Puducherry",
};

// Cloudflare reports ISO region codes, and a few states have an older and a newer one.
const ALIAS: Record<string, string> = { TS: "TG", OR: "OD", CT: "CG", UT: "UK", DH: "DN", DD: "DN" };

export const stateFromRegion = (country?: string, region?: string): string | null => {
  if (country !== "IN" || !region) return null;
  const code = ALIAS[region] ?? region;
  return code in STATES ? code : null;
};
