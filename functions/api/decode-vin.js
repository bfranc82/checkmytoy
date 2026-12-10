/**
 * CheckMyToy LLC (www.checkmytoy.com) — Cloudflare Pages Edge Function
 * Route: GET /api/decode-vin?vin=<17_CHAR_VIN>
 * File Path: functions/api/decode-vin.js
 * Canonical Version: v38 (Off-Road Powersports WMI/PIN + Dual NHTSA & CPSC Recalls + Euro/PIN Check-Digit)
 *
 * Environment Secrets (Optional — Graceful $0-Burn Fallback if Unset):
 *   - UPSTASH_REDIS_REST_URL
 *   - UPSTASH_REDIS_REST_TOKEN
 */

const ALLOWED_ORIGINS = new Set([
  "https://www.checkmytoy.com",
  "https://checkmytoy.com",
  "http://localhost:8788",
  "http://localhost:3000",
  "http://127.0.0.1:8788"
]);

// 77 Verified Powersports World Manufacturer Identifiers (49 CFR Part 565, ISO 3779 & SAE J1116 PINs)
const POWERSPORTS_WMI_DB = {
  // YAMAHA
  JY4: { make: "YAMAHA", mfg: "YAMAHA MOTOR CO., LTD.", country: "JAPAN", cat: "ATV", cpscBrand: "Yamaha", euroOrPin: false, modernOnly: false },
  JY3: { make: "YAMAHA", mfg: "YAMAHA MOTOR CO., LTD.", country: "JAPAN", cat: "ATV", cpscBrand: "Yamaha", euroOrPin: false, modernOnly: false },
  JYA: { make: "YAMAHA", mfg: "YAMAHA MOTOR CO., LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false, modernOnly: false },
  "5Y4": { make: "YAMAHA", mfg: "YAMAHA MOTOR MFG. CORP. OF AMERICA", country: "UNITED STATES (USA)", cat: "ATV", cpscBrand: "Yamaha", euroOrPin: false, modernOnly: true },
  VG5: { make: "YAMAHA", mfg: "YAMAHA MOTOR EUROPE / MBK", country: "FRANCE", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: true, modernOnly: false },
  LPR: { make: "YAMAHA", mfg: "JIANSHE YAMAHA MOTOR CO., LTD.", country: "CHINA", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false, modernOnly: true },
  MH3: { make: "YAMAHA", mfg: "PT YAMAHA INDONESIA MOTOR MFG.", country: "INDONESIA", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false, modernOnly: true },
  RLC: { make: "YAMAHA", mfg: "YAMAHA MOTOR VIETNAM CO., LTD.", country: "VIETNAM", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false, modernOnly: true },

  // HONDA
  JH2: { make: "HONDA", mfg: "HONDA MOTOR CO., LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false, modernOnly: false },
  JH3: { make: "HONDA", mfg: "HONDA MOTOR CO., LTD.", country: "JAPAN", cat: "ATV", cpscBrand: "Honda", euroOrPin: false, modernOnly: false },
  "1HF": { make: "HONDA", mfg: "AMERICAN HONDA MOTOR CO., INC.", country: "UNITED STATES (USA)", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false, modernOnly: false },
  "478": { make: "HONDA", mfg: "HONDA OF SOUTH CAROLINA MFG., INC.", country: "UNITED STATES (USA)", cat: "ATV", cpscBrand: "Honda", euroOrPin: false, modernOnly: true },
  "3H1": { make: "HONDA", mfg: "HONDA DE MEXICO S.A. DE C.V.", country: "MEXICO", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false, modernOnly: true },
  MLH: { make: "HONDA", mfg: "THAI HONDA MANUFACTURING CO., LTD.", country: "THAILAND", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false, modernOnly: true },
  ZDC: { make: "HONDA", mfg: "HONDA ITALIA INDUSTRIALE S.P.A.", country: "ITALY", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: true, modernOnly: false },
  LAL: { make: "HONDA", mfg: "SUNDIRO HONDA MOTORCYCLE CO., LTD.", country: "CHINA", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false, modernOnly: true },
  "9C2": { make: "HONDA", mfg: "MOTO HONDA DA AMAZONIA LTDA.", country: "BRAZIL", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false, modernOnly: true },

  // POLARIS / INDIAN / GEM
  "4XA": { make: "POLARIS", mfg: "POLARIS INDUSTRIES INC.", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "Polaris", euroOrPin: false, modernOnly: false },
  "3NS": { make: "POLARIS", mfg: "POLARIS SALES INC. (MONTERREY)", country: "MEXICO", cat: "UTV", cpscBrand: "Polaris", euroOrPin: false, modernOnly: true },
  "3NE": { make: "POLARIS", mfg: "POLARIS SALES INC. (MEXICO)", country: "MEXICO", cat: "ATV", cpscBrand: "Polaris", euroOrPin: false, modernOnly: true },
  "5VP": { make: "POLARIS", mfg: "POLARIS INDUSTRIES INC.", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "Polaris", euroOrPin: false, modernOnly: true },
  "56K": { make: "INDIAN MOTORCYCLE", mfg: "POLARIS / INDIAN MOTORCYCLE CO.", country: "UNITED STATES (USA)", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false, modernOnly: true },
  "52C": { make: "GEM / POLARIS", mfg: "GLOBAL ELECTRIC MOTORCARS (POLARIS)", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "Polaris", euroOrPin: false, modernOnly: true },
  RF3: { make: "POLARIS / AEON", mfg: "AEON MOTOR CO., LTD. (POLARIS YOUTH)", country: "TAIWAN", cat: "ATV", cpscBrand: "Polaris", euroOrPin: false, modernOnly: true },

  // BRP / CAN-AM
  "2BV": { make: "CAN-AM", mfg: "BOMBARDIER RECREATIONAL PRODUCTS (BRP)", country: "CANADA", cat: "UTV", cpscBrand: "Can-Am", euroOrPin: false, modernOnly: true },
  "2BX": { make: "CAN-AM", mfg: "BOMBARDIER RECREATIONAL PRODUCTS (BRP)", country: "CANADA", cat: "POWERSPORTS", cpscBrand: "Can-Am", euroOrPin: false, modernOnly: true },
  "3JB": { make: "CAN-AM", mfg: "BRP MEXICO S.A. DE C.V.", country: "MEXICO", cat: "UTV", cpscBrand: "Can-Am", euroOrPin: false, modernOnly: true },

  // KAWASAKI
  JKA: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS, LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false, modernOnly: false },
  JKB: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS, LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false, modernOnly: false },
  JK8: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS MFG. (ATV / UTV)", country: "JAPAN / USA", cat: "UTV", cpscBrand: "Kawasaki", euroOrPin: false, modernOnly: false },
  JKS: { make: "KAWASAKI", mfg: "KAWASAKI HEAVY INDUSTRIES, LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false, modernOnly: false },
  JL1: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS CORP., U.S.A. (LINCOLN, NE)", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "Kawasaki", euroOrPin: false, modernOnly: true },
  JA1: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS CORP., U.S.A.", country: "UNITED STATES (USA)", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false, modernOnly: false },
  ML5: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS ENTERPRISE (THAILAND)", country: "THAILAND", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false, modernOnly: true },

  // SUZUKI
  JS1: { make: "SUZUKI", mfg: "SUZUKI MOTOR CORPORATION", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Suzuki", euroOrPin: false, modernOnly: false },
  JSA: { make: "SUZUKI", mfg: "SUZUKI MOTOR CORPORATION (ATV)", country: "JAPAN", cat: "ATV", cpscBrand: "Suzuki", euroOrPin: false, modernOnly: false },
  JSK: { make: "SUZUKI", mfg: "SUZUKI MOTOR CORPORATION", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Suzuki", euroOrPin: false, modernOnly: false },
  "5SA": { make: "SUZUKI", mfg: "SUZUKI MANUFACTURING OF AMERICA CORP. (ROME, GA)", country: "UNITED STATES (USA)", cat: "ATV", cpscBrand: "Suzuki", euroOrPin: false, modernOnly: true },
  LC6: { make: "SUZUKI", mfg: "CHANGZHOU HAOJUE SUZUKI MOTORCYCLE CO.", country: "CHINA", cat: "POWERSPORTS", cpscBrand: "Suzuki", euroOrPin: false, modernOnly: true },
  RFD: { make: "TAI LING / SUZUKI", mfg: "TAI LING MOTOR CO., LTD.", country: "TAIWAN", cat: "ATV", cpscBrand: "Suzuki", euroOrPin: false, modernOnly: true },

  // KTM / HUSQVARNA / GASGAS
  VBK: { make: "KTM / HUSQVARNA / GASGAS", mfg: "KTM AG (PIERER MOBILITY)", country: "AUSTRIA", cat: "DIRT_BIKE", cpscBrand: "KTM", euroOrPin: true, modernOnly: false },
  VTR: { make: "GASGAS / RIEJU", mfg: "RIEJU S.A. / GASGAS MOTOS", country: "SPAIN", cat: "DIRT_BIKE", cpscBrand: "GasGas", euroOrPin: true, modernOnly: true },
  ZCG: { make: "HUSQVARNA / MV AGUSTA", mfg: "MV AGUSTA / CAGIVA / HUSQVARNA ITALY", country: "ITALY", cat: "POWERSPORTS", cpscBrand: "Husqvarna", euroOrPin: true, modernOnly: false },
  MD2: { make: "KTM / HUSQVARNA", mfg: "BAJAJ AUTO LTD. (KTM / HUSQVARNA)", country: "INDIA", cat: "POWERSPORTS", cpscBrand: "KTM", euroOrPin: false, modernOnly: true },

  // ARCTIC CAT / TEXTRON & CFMOTO
  "4UF": { make: "ARCTIC CAT / TEXTRON", mfg: "ARCTIC CAT / TEXTRON SPECIALIZED VEHICLES", country: "UNITED STATES (USA)", cat: "ATV", cpscBrand: "Arctic Cat", euroOrPin: false, modernOnly: false },
  LCE: { make: "CFMOTO", mfg: "ZHEJIANG CFMOTO POWER CO., LTD.", country: "CHINA", cat: "UTV", cpscBrand: "CFMOTO", euroOrPin: false, modernOnly: true },

  // EUROPEAN ENDURO, TRIALS & MOTORCYCLES (BETA, SHERCO, TM RACING, APRILIA, DUCATI, TRIUMPH, BMW)
  ZD3: { make: "BETA MOTOR", mfg: "BETAMOTOR S.P.A.", country: "ITALY", cat: "DIRT_BIKE", cpscBrand: "Beta", euroOrPin: true, modernOnly: true },
  VNB: { make: "SHERCO", mfg: "SHERCO MOTORCYCLES SARL", country: "FRANCE", cat: "DIRT_BIKE", cpscBrand: "Sherco", euroOrPin: true, modernOnly: true },
  ZKH: { make: "TM RACING", mfg: "TM RACING S.P.A. (PESARO)", country: "ITALY", cat: "DIRT_BIKE", cpscBrand: "", euroOrPin: true, modernOnly: true },
  ZD4: { make: "APRILIA", mfg: "PIAGGIO & C. S.P.A. (APRILIA)", country: "ITALY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true, modernOnly: false },
  ZDM: { make: "DUCATI", mfg: "DUCATI MOTOR HOLDING S.P.A.", country: "ITALY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true, modernOnly: false },
  ZGU: { make: "MOTO GUZZI", mfg: "PIAGGIO & C. S.P.A. (MOTO GUZZI)", country: "ITALY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true, modernOnly: false },
  ZAP: { make: "PIAGGIO / VESPA", mfg: "PIAGGIO & C. S.P.A.", country: "ITALY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true, modernOnly: false },
  SMT: { make: "TRIUMPH", mfg: "TRIUMPH MOTORCYCLES LTD.", country: "UNITED KINGDOM", cat: "POWERSPORTS", cpscBrand: "Triumph", euroOrPin: true, modernOnly: false },
  SMR: { make: "TRIUMPH", mfg: "TRIUMPH MOTORCYCLES LTD.", country: "UNITED KINGDOM / THAILAND", cat: "POWERSPORTS", cpscBrand: "Triumph", euroOrPin: true, modernOnly: true },
  WB1: { make: "BMW MOTORRAD", mfg: "BAYERISCHE MOTOREN WERKE AG", country: "GERMANY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true, modernOnly: false },
  WB3: { make: "BMW MOTORRAD", mfg: "BAYERISCHE MOTOREN WERKE AG", country: "GERMANY", cat: "POWERSPORTS", cpscBrand: "", euroOrPin: true, modernOnly: false },
  WB4: { make: "BMW MOTORRAD", mfg: "BAYERISCHE MOTOREN WERKE AG", country: "GERMANY", cat: "POWERSPORTS", cpscBrand: "", euroOrPin: true, modernOnly: true },

  // HARLEY-DAVIDSON, ZERO & ROYAL ENFIELD
  "1HD": { make: "HARLEY-DAVIDSON", mfg: "HARLEY-DAVIDSON MOTOR COMPANY", country: "UNITED STATES (USA)", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false, modernOnly: false },
  "5HD": { make: "HARLEY-DAVIDSON", mfg: "HARLEY-DAVIDSON MOTOR COMPANY (INTL)", country: "UNITED STATES (USA)", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false, modernOnly: true },
  MLY: { make: "HARLEY-DAVIDSON", mfg: "HARLEY-DAVIDSON THAILAND", country: "THAILAND", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false, modernOnly: true },
  MEG: { make: "HARLEY-DAVIDSON", mfg: "HARLEY-DAVIDSON / HERO INDIA", country: "INDIA", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false, modernOnly: true },
  "538": { make: "ZERO MOTORCYCLES", mfg: "ZERO MOTORCYCLES INC.", country: "UNITED STATES (USA)", cat: "POWERSPORTS", cpscBrand: "Zero", euroOrPin: false, modernOnly: true },
  ME3: { make: "ROYAL ENFIELD", mfg: "EICHER MOTORS LTD. (ROYAL ENFIELD)", country: "INDIA", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false, modernOnly: true },

  // UTILITY SIDE-BY-SIDE EQUIPMENT PINs (JOHN DEERE GATOR & KUBOTA RTV)
  "1M0": { make: "JOHN DEERE GATOR", mfg: "DEERE & COMPANY (HORICON WORKS)", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "John Deere", euroOrPin: true, modernOnly: true },
  JKU: { make: "KUBOTA RTV", mfg: "KUBOTA CORPORATION", country: "JAPAN / USA", cat: "UTV", cpscBrand: "Kubota", euroOrPin: true, modernOnly: true },

  // KAYO, HISUN, LINHAI, KYMCO, TGB, MASSIMO, BENNCHE, SSR, ODES & SEGWAY
  L6J: { make: "KAYO", mfg: "ZHEJIANG KAYO MOTOR CO., LTD.", country: "CHINA", cat: "DIRT_BIKE", cpscBrand: "Kayo", euroOrPin: true, modernOnly: true },
  LWG: { make: "HISUN", mfg: "CHONGQING HUANSONG SCIENCE & TECH (HISUN)", country: "CHINA", cat: "UTV", cpscBrand: "Hisun", euroOrPin: true, modernOnly: true },
  L4H: { make: "LINHAI", mfg: "JIANGSU LINHAI POWER MACHINERY GROUP", country: "CHINA", cat: "ATV", cpscBrand: "Linhai", euroOrPin: true, modernOnly: true },
  LL8: { make: "LINHAI / MASSIMO", mfg: "JIANGSU LINHAI YAMAHA / MASSIMO OEM", country: "CHINA", cat: "UTV", cpscBrand: "Massimo", euroOrPin: true, modernOnly: true },
  RFB: { make: "KYMCO", mfg: "KWANG YANG MOTOR CO., LTD. (KYMCO)", country: "TAIWAN", cat: "ATV", cpscBrand: "Kymco", euroOrPin: false, modernOnly: true },
  RFC: { make: "TGB", mfg: "TAIWAN GOLDEN BEE CO., LTD.", country: "TAIWAN", cat: "ATV", cpscBrand: "TGB", euroOrPin: false, modernOnly: true },
  RKR: { make: "YAMAHA / TAIWAN", mfg: "YAMAHA MOTOR TAIWAN CO., LTD.", country: "TAIWAN", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false, modernOnly: true },
  LFG: { make: "CHUANL / MASSIMO / BENNCHE", mfg: "TAIZHOU CHUANL MOTORCYCLE MFG. CO.", country: "CHINA", cat: "UTV", cpscBrand: "Massimo", euroOrPin: true, modernOnly: true },
  L5Y: { make: "ZNEN / SSR", mfg: "TAIZHOU ZHONGNENG MOTORCYCLE CO., LTD.", country: "CHINA", cat: "POWERSPORTS", cpscBrand: "SSR", euroOrPin: true, modernOnly: true },
  L6F: { make: "ODES", mfg: "SHANDONG LIANGZI POWER CO., LTD. (ODES)", country: "CHINA", cat: "UTV", cpscBrand: "Odes", euroOrPin: true, modernOnly: true },
  L6K: { make: "SEGWAY / HOWHIT", mfg: "POWERSPORTS OFF-ROAD OEM", country: "CHINA", cat: "UTV", cpscBrand: "Segway", euroOrPin: true, modernOnly: true }
};

function buildCorsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  let allowOrigin = "https://www.checkmytoy.com";
  if (ALLOWED_ORIGINS.has(origin) || /^https:\/\/([a-z0-9-]+\.)?checkmytoy[a-z0-9-]*\.pages\.dev$/i.test(origin)) {
    allowOrigin = origin;
  }
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Accept",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
    "Vary": "Origin"
  };
}

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: buildCorsHeaders(context.request) });
}

function verifyModulo11CheckDigit(vin) {
  if (!vin || vin.length !== 17) return false;
  const translit = {
    A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8,
    J: 1, K: 2, L: 3, M: 4, N: 5, P: 7, R: 9,
    S: 2, T: 3, U: 4, V: 5, W: 6, X: 7, Y: 8, Z: 9,
    "0": 0, "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7, "8": 8, "9": 9
  };
  const weights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
  let sum = 0;
  for (let i = 0; i < 17; i++) {
    const val = translit[vin[i]];
    if (val === undefined) return false;
    sum += val * weights[i];
  }
  const remainder = sum % 11;
  const expected = remainder === 10 ? "X" : String(remainder);
  return vin[8] === expected;
}

function evaluateCheckDigitStandard(vin, wmiEntry) {
  const validMod11 = verifyModulo11CheckDigit(vin);
  if (validMod11) {
    return {
      validModulo11: true,
      status: "valid",
      standard: "49_cfr_565",
      label: "49 CFR § 565 Check-Digit Valid ✓"
    };
  }
  const firstChar = vin[0];
  const ninthChar = vin[8];
  const isEuroRegion = /^[S-Z]$/.test(firstChar);
  const isNonXAlphaNinth = /^[A-WYZ]$/.test(ninthChar);
  const isKnownEuroOrPinWmi = Boolean(wmiEntry && wmiEntry.euroOrPin);

  if (isEuroRegion || isNonXAlphaNinth || isKnownEuroOrPinWmi) {
    return {
      validModulo11: false,
      status: "euro_or_pin_exempt",
      standard: "euro_iso_3779_or_pin",
      label: "Euro ISO-3779 / PIN (Inspect Stamp)"
    };
  }
  return {
    validModulo11: false,
    status: "alert",
    standard: "49_cfr_565_mismatch",
    label: "Check-Digit Alert — Inspect Frame"
  };
}

function decodeWmiCountry(vin) {
  const c1 = vin[0];
  const c2 = vin[1];
  if (c1 === "1" || c1 === "4" || c1 === "5") return "UNITED STATES (USA)";
  if (c1 === "2") return "CANADA";
  if (c1 === "3") return "MEXICO";
  if (c1 === "J") return "JAPAN";
  if (c1 === "K") return "SOUTH KOREA";
  if (c1 === "L") return "CHINA";
  if (c1 === "M") return (c2 >= "A" && c2 <= "E") ? "INDIA" : "THAILAND / INDONESIA";
  if (c1 === "R") return (c2 >= "F" && c2 <= "K") ? "TAIWAN" : "VIETNAM / ASIA";
  if (c1 === "S") return "UNITED KINGDOM";
  if (c1 === "V") return (c2 >= "A" && c2 <= "E") ? "AUSTRIA" : (c2 >= "F" && c2 <= "R" ? "FRANCE" : "SPAIN / EUROPE");
  if (c1 === "W") return "GERMANY";
  if (c1 === "Y") return "SWEDEN / FINLAND";
  if (c1 === "Z") return "ITALY";
  if (c1 === "9") return "BRAZIL";
  return "ISO-3779 INTERNATIONAL PLANT";
}

function decodeVinModelYear(vin) {
  const code = vin[9];
  const digitYears = {
    "1": 2001, "2": 2002, "3": 2003, "4": 2004, "5": 2005,
    "6": 2006, "7": 2007, "8": 2008, "9": 2009
  };
  if (digitYears[code]) return String(digitYears[code]);

  const letterYears = {
    A: 2010, B: 2011, C: 2012, D: 2013, E: 2014, F: 2015, G: 2016, H: 2017,
    J: 2018, K: 2019, L: 2020, M: 2021, N: 2022, P: 2023, R: 2024, S: 2025,
    T: 2026, V: 2027, W: 1998, X: 1999, Y: 2000
  };
  if (letterYears[code]) return String(letterYears[code]);
  return "";
}

function lookupPowersportsWmi(vin) {
  const wmi3 = vin.slice(0, 3);
  if (POWERSPORTS_WMI_DB[wmi3]) return POWERSPORTS_WMI_DB[wmi3];
  if (vin[2] === "9") {
    const wmi2 = vin.slice(0, 2);
    for (const key of Object.keys(POWERSPORTS_WMI_DB)) {
      if (key.slice(0, 2) === wmi2) return POWERSPORTS_WMI_DB[key];
    }
  }
  return null;
}

function classifyOffRoadCategory(vehicle, wmiEntry) {
  const combined = [
    vehicle.Model || "",
    vehicle.Series || "",
    vehicle.VehicleType || "",
    vehicle.BodyClass || "",
    vehicle.Make || ""
  ].join(" ").toUpperCase();

  if (/\b(RZR|RANGER|MAVERICK|DEFENDER|COMMANDER|PIONEER|TALON|MULE|TERYX|KRX|WOLVERINE|YXZ|ZFORCE|UFORCE|GATOR|RTV|WILDCAT|PROWLER|SIDE-BY-SIDE|UTV|ROV)\b/.test(combined)) {
    return "UTV";
  }
  if (/\b(ATV|QUAD|FOURTRAX|RANCHER|FOREMAN|RUBICON|SPORTSMAN|SCRAMBLER|OUTLANDER|RENEGADE|GRIZZLY|RAPTOR|KODIAK|YFZ|BRUTE FORCE|KINGQUAD|CFORCE|ALTERRA)\b/.test(combined)) {
    return "ATV";
  }
  if (/\b(DIRT|MOTOCROSS|ENDURO|OFF-ROAD|TRIALS|YZ\d|WR\d|CRF|XR\d|KX\d|KLX|RM-Z|DR-Z|SX-F|XC-W|EXC|TE\d|FE\d|FC\d|BETA|SHERCO|TM RACING|KAYO)\b/.test(combined)) {
    return "DIRT_BIKE";
  }
  if (/\b(HARLEY|STREET GLIDE|ROAD GLIDE|SPORTSTER|SOFTAIL|CRUISER|TOURING|SPORTBIKE|NINJA|GSX-R|CBR|YZF-R|SPYDER|RYKER|DUCATI|APRILIA|MOTO GUZZI|INDIAN)\b/.test(combined)) {
    return "STREET_MOTORCYCLE";
  }
  if (wmiEntry && wmiEntry.cat) return wmiEntry.cat;
  if (combined.includes("OFF-ROAD")) return "POWERSPORTS";
  if (combined.includes("MOTORCYCLE")) return "STREET_MOTORCYCLE";
  return "POWERSPORTS";
}

function inferCpscBrandKeyword(makeStr, wmiEntry) {
  if (wmiEntry && wmiEntry.cpscBrand) return wmiEntry.cpscBrand;
  const m = (makeStr || "").toUpperCase();
  const knownBrands = [
    ["POLARIS", "Polaris"], ["CAN-AM", "Can-Am"], ["BRP", "Can-Am"], ["BOMBARDIER", "Can-Am"],
    ["YAMAHA", "Yamaha"], ["HONDA", "Honda"], ["KAWASAKI", "Kawasaki"], ["SUZUKI", "Suzuki"],
    ["CFMOTO", "CFMOTO"], ["KTM", "KTM"], ["HUSQVARNA", "Husqvarna"], ["GASGAS", "GasGas"],
    ["ARCTIC CAT", "Arctic Cat"], ["TEXTRON", "Textron"], ["TRACKER", "Tracker"],
    ["HISUN", "Hisun"], ["KAYO", "Kayo"], ["LINHAI", "Linhai"], ["KYMCO", "Kymco"],
    ["MASSIMO", "Massimo"], ["BENNCHE", "Bennche"], ["SSR", "SSR"], ["ODES", "Odes"],
    ["SEGWAY", "Segway"], ["JOHN DEERE", "John Deere"], ["DEERE", "John Deere"],
    ["KUBOTA", "Kubota"], ["BETA", "Beta"], ["SHERCO", "Sherco"], ["ZERO", "Zero"]
  ];
  for (const [needle, brand] of knownBrands) {
    if (m.includes(needle)) return brand;
  }
  return "";
}

function extractModelFamilyToken(modelStr) {
  const m = (modelStr || "").toUpperCase().trim();
  if (!m || m.includes("POWERSPORTS") || m.includes("17-DIGIT") || m.includes("VERIFIED")) return "";
  const tokens = [
    "RZR", "RANGER", "GENERAL", "SPORTSMAN", "SCRAMBLER",
    "MAVERICK", "DEFENDER", "COMMANDER", "OUTLANDER", "RENEGADE",
    "YFZ", "YXZ", "GRIZZLY", "RAPTOR", "KODIAK", "WOLVERINE",
    "PIONEER", "TALON", "FOURTRAX", "RANCHER", "FOREMAN", "RUBICON", "TRX",
    "MULE", "TERYX", "KRX", "BRUTE FORCE", "KINGQUAD",
    "CFORCE", "ZFORCE", "UFORCE", "GATOR", "RTV", "WILDCAT", "PROWLER", "ALTERRA"
  ];
  for (const t of tokens) {
    if (m.includes(t)) return t;
  }
  const firstWord = m.split(/[\s/-]+/)[0] || "";
  return firstWord.length >= 3 ? firstWord : "";
}

function recallMatchesYear(text, yr) {
  if (!yr || isNaN(yr)) return true;
  const yearsMentioned = text.match(/\b20[0-2]\d\b/g);
  if (!yearsMentioned || yearsMentioned.length === 0) return true;
  if (yearsMentioned.includes(String(yr))) return true;
  const rangeRegex = /\b(20[0-2]\d)\s*(?:through|to|-|–)\s*(20[0-2]\d)\b/gi;
  let match;
  while ((match = rangeRegex.exec(text)) !== null) {
    const y1 = parseInt(match[1], 10);
    const y2 = parseInt(match[2], 10);
    if (yr >= Math.min(y1, y2) && yr <= Math.max(y1, y2)) return true;
  }
  return false;
}

async function fetchCpscOffRoadRecalls(cpscBrand, modelStr, modelYear) {
  if (!cpscBrand) return { items: [], matchScope: "none" };
  const yr = parseInt(modelYear, 10);
  const startYear = (!isNaN(yr) && yr >= 2006 && yr <= 2028) ? Math.max(2008, yr - 1) : 2016;
  const baseApi = "https://www.saferproducts.gov/RestWebServices/Recall?format=json&RecallDateStart=" + startYear + "-01-01";
  const reqInit = {
    headers: { Accept: "application/json", "User-Agent": "CheckMyToy-VIN-SafetyCheck/v38" },
    signal: AbortSignal.timeout(4500)
  };

  // Query both RecallTitle and ProductName and deduplicate by RecallID/RecallNumber per CPSC Programmer's Guide
  const [titleSettled, prodSettled] = await Promise.allSettled([
    fetch(baseApi + "&RecallTitle=" + encodeURIComponent(cpscBrand), reqInit).then((r) => (r.ok ? r.json() : [])),
    fetch(baseApi + "&ProductName=" + encodeURIComponent(cpscBrand), reqInit).then((r) => (r.ok ? r.json() : []))
  ]);

  const combinedRaw = [
    ...(titleSettled.status === "fulfilled" && Array.isArray(titleSettled.value) ? titleSettled.value : []),
    ...(prodSettled.status === "fulfilled" && Array.isArray(prodSettled.value) ? prodSettled.value : [])
  ];
  if (combinedRaw.length === 0) return { items: [], matchScope: "none" };

  const seenIds = new Set();
  const rawList = [];
  for (const rec of combinedRaw) {
    if (!rec || typeof rec !== "object" || (!rec.RecallNumber && !rec.RecallID)) continue;
    const key = String(rec.RecallNumber || rec.RecallID);
    if (seenIds.has(key)) continue;
    seenIds.add(key);
    rawList.push(rec);
  }

  const powersportsInclude = /\b(atv|atvs|all-terrain|quad|utv|utvs|rov|rovs|off-highway|side-by-side|off-road|dirt bike|motocross|dual-sport|mini bike|pit bike|youth motorcycle|rzr|ranger|general|sportsman|scrambler|maverick|defender|commander|outlander|renegade|grizzly|raptor|kodiak|wolverine|yxz|yfz|fourtrax|rancher|foreman|rubicon|pioneer|talon|mule|teryx|krx|brute force|kingquad|cforce|zforce|uforce|gator|wildcat|prowler|alterra)\b/i;
  const nonPowersportsExclude = /\b(lawn\s*mower|walk-behind|snow\s*thrower|snowblower|portable\s*generator|inverter\s*generator|pressure\s*washer|string\s*trimmer|chainsaw|leaf\s*blower|outboard\s*engine)\b/i;
  const strictOffRoadOverride = /\b(atv|utv|rov|off-highway|side-by-side|rzr|ranger|maverick|defender|pioneer|talon|mule|teryx|gator)\b/i;

  const modelToken = extractModelFamilyToken(modelStr);
  const powersportsFiltered = [];

  for (const r of rawList) {
    const prodNames = Array.isArray(r.Products) ? r.Products.map((p) => (p.Name || "") + " " + (p.Type || "")).join(" ") : "";
    const fullText = [r.Title || "", r.Description || "", prodNames].join(" ");
    if (!powersportsInclude.test(fullText)) continue;
    if (nonPowersportsExclude.test(fullText) && !strictOffRoadOverride.test(fullText)) continue;
    if (!recallMatchesYear(fullText, yr)) continue;
    powersportsFiltered.push({ raw: r, fullText });
  }

  let finalMatches = powersportsFiltered;
  let matchScope = "make_offroad_recent";

  if (modelToken) {
    finalMatches = powersportsFiltered.filter((item) => item.fullText.toUpperCase().includes(modelToken));
    matchScope = finalMatches.length > 0 ? "model_match" : "none";
  } else if (finalMatches.length === 0) {
    matchScope = "none";
  }

  finalMatches.sort((a, b) => String(b.raw.RecallDate || "").localeCompare(String(a.raw.RecallDate || "")));

  const normalized = finalMatches.slice(0, 4).map(({ raw }) => {
    const hazard = (Array.isArray(raw.Hazards) && raw.Hazards[0] && raw.Hazards[0].Name) || "Off-Road Safety Recall";
    const remedy = (Array.isArray(raw.Remedies) && raw.Remedies[0] && raw.Remedies[0].Name) || "";
    return {
      agency: "CPSC",
      NHTSACampaignNumber: raw.RecallNumber ? "CPSC #" + raw.RecallNumber : "CPSC Notice",
      RecallDate: String(raw.RecallDate || "").slice(0, 10),
      Component: hazard,
      Title: raw.Title || "",
      Summary: raw.Description || raw.Title || "",
      Remedy: remedy,
      URL: raw.URL || "https://www.cpsc.gov/Recalls",
      SourceCredit: "Source: U.S. CPSC Recalls (SaferProducts.gov Recall API)"
    };
  });

  return { items: normalized, matchScope };
}

async function fetchNhtsaRecalls(make, model, modelYear, vin) {
  if (!make || !model || !modelYear || !/^\d{4}$/.test(String(modelYear))) return [];
  if (/POWERSPORTS|17-DIGIT|VERIFIED|UNLISTED/i.test(model)) return [];
  const url =
    "https://api.nhtsa.gov/recalls/recallsByVehicle?make=" + encodeURIComponent(make) +
    "&model=" + encodeURIComponent(model) +
    "&modelYear=" + encodeURIComponent(modelYear);

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(4500)
  });
  if (!res.ok) return [];
  const data = await res.json();
  const results = Array.isArray(data && data.results) ? data.results : [];
  return results.slice(0, 4).map((r) => ({
    agency: "NHTSA",
    NHTSACampaignNumber: r.NHTSACampaignNumber || "NHTSA Campaign",
    RecallDate: r.ReportReceivedDate || "",
    Component: r.Component || "Highway Safety Campaign",
    Title: "",
    Summary: r.Summary || "",
    Remedy: r.Remedy || "",
    URL: "https://www.nhtsa.gov/recalls?vin=" + encodeURIComponent(vin),
    SourceCredit: "Source: U.S. DOT / NHTSA Safety Recalls API"
  }));
}

async function upstashCommand(env, commandArgs) {
  const url = env && env.UPSTASH_REDIS_REST_URL;
  const token = env && env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + token,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(commandArgs),
    signal: AbortSignal.timeout(1500)
  });
  if (!res.ok) return null;
  const json = await res.json();
  return json ? json.result : null;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const headers = buildCorsHeaders(request);
  const reqUrl = new URL(request.url);
  const rawVin = (reqUrl.searchParams.get("vin") || "").trim().toUpperCase().replace(/[\s-]/g, "");

  if (/[IOQ]/.test(rawVin)) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "Federal 17-digit VIN standards (49 CFR § 565) prohibit I, O, and Q. Replace O with 0 or I with 1."
      }),
      { status: 400, headers }
    );
  }

  const cleanVin = rawVin.replace(/[^A-HJ-NPR-Z0-9]/g, "");
  if (cleanVin.length !== 17) {
    return new Response(
      JSON.stringify({
        ok: false,
        error: "Please enter a complete 17-character powersports VIN or PIN."
      }),
      { status: 400, headers }
    );
  }

  // Optional Upstash per-IP anti-scraping rate limit (30 req / 60s) & 24h de-identified VIN spec cache
  const clientIp = request.headers.get("CF-Connecting-IP") || "anon";
  const minuteBucket = Math.floor(Date.now() / 60000);
  const rlKey = `cmt:rl:vin:${clientIp}:${minuteBucket}`;
  const cacheKey = `cmt:v38:vin:v4:${cleanVin}`;

  try {
    const reqCount = await upstashCommand(env, ["INCR", rlKey]);
    if (typeof reqCount === "number") {
      if (reqCount === 1) {
        context.waitUntil(upstashCommand(env, ["EXPIRE", rlKey, 65]).catch(() => {}));
      }
      if (reqCount > 30) {
        return new Response(
          JSON.stringify({ ok: false, error: "Rate limit exceeded. Please wait 60 seconds and try again." }),
          { status: 429, headers }
        );
      }
    }
    const cachedStr = await upstashCommand(env, ["GET", cacheKey]);
    if (cachedStr) {
      const parsed = JSON.parse(cachedStr);
      parsed.cached = true;
      return new Response(JSON.stringify(parsed), {
        status: 200,
        headers: { ...headers, "Cache-Control": "public, max-age=3600, s-maxage=86400" }
      });
    }
  } catch (e) {
    // Fail open if Upstash is unconfigured or unreachable
  }

  const wmiEntry = lookupPowersportsWmi(cleanVin);
  const checkDigit = evaluateCheckDigitStandard(cleanVin, wmiEntry);
  const fallbackYear = decodeVinModelYear(cleanVin);
  const fallbackCountry = (wmiEntry && wmiEntry.country) || decodeWmiCountry(cleanVin);

  let nhtsaVehicle = null;
  try {
    const vpicRes = await fetch(
      "https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/" + encodeURIComponent(cleanVin) + "?format=json",
      { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000) }
    );
    if (vpicRes.ok) {
      const vpicData = await vpicRes.json();
      nhtsaVehicle = (vpicData && vpicData.Results && vpicData.Results[0]) || null;
    }
  } catch (e) {}

  const cleanField = (val) => {
    const s = String(val || "").trim();
    if (!s || /^NOT APPLICABLE$/i.test(s)) return "";
    return s;
  };

  const nhtsaMake = nhtsaVehicle ? cleanField(nhtsaVehicle.Make) : "";
  const nhtsaMfg = nhtsaVehicle ? cleanField(nhtsaVehicle.Manufacturer) : "";
  const nhtsaModel = nhtsaVehicle ? cleanField(nhtsaVehicle.Model) : "";
  const nhtsaSeries = nhtsaVehicle ? cleanField(nhtsaVehicle.Series) : "";
  const nhtsaYear = nhtsaVehicle ? cleanField(nhtsaVehicle.ModelYear) : "";
  const nhtsaType = nhtsaVehicle ? cleanField(nhtsaVehicle.VehicleType) : "";
  const nhtsaBody = nhtsaVehicle ? cleanField(nhtsaVehicle.BodyClass) : "";
  const nhtsaCC = nhtsaVehicle ? cleanField(nhtsaVehicle.DisplacementCC) : "";
  const nhtsaCyl = nhtsaVehicle ? cleanField(nhtsaVehicle.EngineCylinders) : "";
  const nhtsaFuel = nhtsaVehicle ? cleanField(nhtsaVehicle.FuelTypePrimary) : "";
  const nhtsaCountry = nhtsaVehicle ? cleanField(nhtsaVehicle.PlantCountry) : "";
  const nhtsaCity = nhtsaVehicle ? cleanField(nhtsaVehicle.PlantCity) : "";

  let decodeSource = "nhtsa_vpic";
  let vehicle = {};

  if (nhtsaMake || nhtsaMfg) {
    const resolvedMake = nhtsaMake || (wmiEntry ? wmiEntry.make : nhtsaMfg);
    vehicle = {
      ModelYear: nhtsaYear || fallbackYear || "Verified",
      Make: resolvedMake,
      Manufacturer: nhtsaMfg || (wmiEntry ? wmiEntry.mfg : resolvedMake),
      Model: nhtsaModel || nhtsaSeries || (wmiEntry && wmiEntry.cat === "ATV" ? "ATV / 4x4 Quad" : wmiEntry && wmiEntry.cat === "UTV" ? "UTV / Side-by-Side" : wmiEntry && wmiEntry.cat === "DIRT_BIKE" ? "Off-Road Dirt Bike" : "Powersports Vehicle"),
      Series: nhtsaSeries,
      VehicleType: nhtsaType || (wmiEntry ? wmiEntry.cat.replace("_", " ") : "Powersports Vehicle"),
      BodyClass: nhtsaBody,
      DisplacementCC: nhtsaCC,
      EngineCylinders: nhtsaCyl,
      FuelTypePrimary: nhtsaFuel,
      PlantCountry: nhtsaCountry || fallbackCountry,
      PlantCity: nhtsaCity
    };
  } else if (wmiEntry) {
    decodeSource = "powersports_wmi_fallback";
    const catLabelMap = {
      ATV: "ATV / Off-Road Quad",
      UTV: "UTV / Side-by-Side (ROV)",
      DIRT_BIKE: "Off-Road Dirt Bike / Enduro",
      STREET_MOTORCYCLE: "Motorcycle",
      POWERSPORTS: "Powersports Vehicle"
    };
    vehicle = {
      ModelYear: fallbackYear || "Verified",
      Make: wmiEntry.make,
      Manufacturer: wmiEntry.mfg,
      Model: catLabelMap[wmiEntry.cat] || "Powersports Vehicle",
      Series: "",
      VehicleType: (catLabelMap[wmiEntry.cat] || "Off-Road Powersports") + " (WMI Verified)",
      BodyClass: "",
      DisplacementCC: "",
      EngineCylinders: "",
      FuelTypePrimary: "",
      PlantCountry: wmiEntry.country,
      PlantCity: ""
    };
  } else {
    decodeSource = "iso_pin_fallback";
    vehicle = {
      ModelYear: fallbackYear || "Verified",
      Make: "OFF-ROAD / SPECIALTY WMI (" + cleanVin.slice(0, 3) + ")",
      Manufacturer: "Unregistered Off-Road PIN / Specialty WMI (" + cleanVin.slice(0, 3) + ")",
      Model: "17-Digit Off-Road VIN / PIN",
      Series: "",
      VehicleType: "Off-Road Powersports / Equipment PIN",
      BodyClass: "",
      DisplacementCC: "",
      EngineCylinders: "",
      FuelTypePrimary: "",
      PlantCountry: fallbackCountry,
      PlantCity: ""
    };
  }

  const offRoadCategory = classifyOffRoadCategory(vehicle, wmiEntry);
  vehicle.OffRoadCategory = offRoadCategory;

  // Query NHTSA (highway) and CPSC SaferProducts.gov (off-road ATVs, UTVs, dirt bikes) in parallel
  const cpscBrand = inferCpscBrandKeyword(vehicle.Make, wmiEntry);
  const shouldQueryCpsc = offRoadCategory !== "STREET_MOTORCYCLE" && Boolean(cpscBrand);

  const [nhtsaSettled, cpscSettled] = await Promise.allSettled([
    fetchNhtsaRecalls(vehicle.Make, nhtsaModel || vehicle.Model, vehicle.ModelYear, cleanVin),
    shouldQueryCpsc ? fetchCpscOffRoadRecalls(cpscBrand, nhtsaModel || "", vehicle.ModelYear) : Promise.resolve({ items: [], matchScope: "none" })
  ]);

  const nhtsaRecalls = nhtsaSettled.status === "fulfilled" ? nhtsaSettled.value : [];
  const cpscResult = cpscSettled.status === "fulfilled" ? cpscSettled.value : { items: [], matchScope: "none" };
  const cpscRecalls = cpscResult.items || [];

  const combinedRecalls = [...cpscRecalls, ...nhtsaRecalls].slice(0, 5);
  const searchQueryTerm = [cpscBrand || vehicle.Make, extractModelFamilyToken(nhtsaModel || "")].filter(Boolean).join(" ").trim();

  const payload = {
    ok: true,
    vin: cleanVin,
    cached: false,
    decodeSource,
    checkDigit,
    vehicle,
    recalls: combinedRecalls,
    recallMeta: {
      jurisdiction: shouldQueryCpsc ? "CPSC+NHTSA" : "NHTSA",
      offRoadCategory,
      nhtsaCount: nhtsaRecalls.length,
      cpscCount: cpscRecalls.length,
      cpscMatchScope: cpscResult.matchScope,
      cpscSearchUrl: "https://www.cpsc.gov/Recalls",
      nhtsaSearchUrl: "https://www.nhtsa.gov/recalls?vin=" + encodeURIComponent(cleanVin),
      sourceAttribution: shouldQueryCpsc
        ? "Sources: U.S. CPSC Recalls (SaferProducts.gov Recall API) & U.S. DOT / NHTSA"
        : "Source: U.S. DOT / NHTSA Safety Recalls API"
    }
  };

  try {
    context.waitUntil(
      upstashCommand(env, ["SET", cacheKey, JSON.stringify(payload), "EX", 86400]).catch(() => {})
    );
  } catch (e) {}

  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { ...headers, "Cache-Control": "public, max-age=3600, s-maxage=86400" }
  });
}
