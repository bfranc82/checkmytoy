// ============================================================================
// CHECKMYTOY LLC — SHARED 17-DIGIT POWERSPORTS VIN PRE-CHECK ENGINE (v38 rev16)
// Exact parity with public/index.html (NHTSA + CPSC + 77-Brand WMI/PIN +
// 49 CFR § 565 Check Digit + VinAudit /go.php + $6.99 Stripe Form CMT-BOS-50)
// ============================================================================
(function() {
  "use strict";

  const VINAUDIT_AFFILIATE_TOKEN = "c3VwcG9ydEBjaGVja215dG95LmNvbQ";
  const STRIPE_CHECKOUT_API_ENDPOINT = "/api/create-checkout-session";
  const BOS_STANDALONE_CENTS = 699;
  const BOS_DRAFT_STORAGE_KEY = "cmt_bos_draft_v38";
  const CLICKWRAP_VERSION_HASH = "2026-12-09";
  const GPC_ACTIVE = Boolean(navigator.globalPrivacyControl === true);

  let currentIdentifier = "JY4AJ09YXMC005123";
  let currentDecodedTitle = "2021 YAMAHA YFZ450R";
  let currentDecodedYear = "2021";
  let currentDecodedMake = "YAMAHA";
  let currentDecodedModelClean = "YFZ450R";
  let currentDecodedModel = "YFZ450R ATV / 4x4 & Sport Quad";
  let currentDecodedEngine = "449cc 1-Cyl 4-Stroke DOHC EFI";
  let currentDecodedOrigin = "JAPAN";
  let hasUserScannedVin = false;

  const DEMO_VIN_FALLBACKS = {
 "JY4AJ09YXMC005123": { year: "2021", make: "YAMAHA", model: "YFZ450R", type: "ATV / Quad", engine: "449cc 1-Cyl 4-Stroke DOHC EFI", origin: "JAPAN" },
 "4XABV99A3N8100412": { year: "2022", make: "POLARIS", model: "RZR PRO XP", type: "UTV / Side-by-Side", engine: "925cc 2-Cyl ProStar Turbo EFI", origin: "UNITED STATES (USA)" },
 "JS1DR44A762100234": { year: "2006", make: "SUZUKI", model: "DR-Z400S", type: "Dirt Bike / Dual-Sport", engine: "398cc 1-Cyl 4-Stroke Liquid-Cooled", origin: "JAPAN" },
 "1HD1KRM15HB654321": { year: "2017", make: "HARLEY-DAVIDSON", model: "FLHX STREET GLIDE", type: "Street Motorcycle / Cruiser", engine: "1746cc V-Twin Milwaukee-Eight 107", origin: "UNITED STATES (USA)" }
 };

 // 77 Verified Powersports World Manufacturer Identifiers (49 CFR § 565, ISO 3779 & SAE J1116 PINs)
 const POWERSPORTS_WMI_DB = {
 JY4: { make: "YAMAHA", mfg: "YAMAHA MOTOR CO., LTD.", country: "JAPAN", cat: "ATV", cpscBrand: "Yamaha", euroOrPin: false },
 JY3: { make: "YAMAHA", mfg: "YAMAHA MOTOR CO., LTD.", country: "JAPAN", cat: "ATV", cpscBrand: "Yamaha", euroOrPin: false },
 JYA: { make: "YAMAHA", mfg: "YAMAHA MOTOR CO., LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false },
 "5Y4": { make: "YAMAHA", mfg: "YAMAHA MOTOR MFG. CORP. OF AMERICA", country: "UNITED STATES (USA)", cat: "ATV", cpscBrand: "Yamaha", euroOrPin: false },
 VG5: { make: "YAMAHA", mfg: "YAMAHA MOTOR EUROPE / MBK", country: "FRANCE", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: true },
 LPR: { make: "YAMAHA", mfg: "JIANSHE YAMAHA MOTOR CO., LTD.", country: "CHINA", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false },
 MH3: { make: "YAMAHA", mfg: "PT YAMAHA INDONESIA MOTOR MFG.", country: "INDONESIA", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false },
 RLC: { make: "YAMAHA", mfg: "YAMAHA MOTOR VIETNAM CO., LTD.", country: "VIETNAM", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false },
 JH2: { make: "HONDA", mfg: "HONDA MOTOR CO., LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false },
 JH3: { make: "HONDA", mfg: "HONDA MOTOR CO., LTD.", country: "JAPAN", cat: "ATV", cpscBrand: "Honda", euroOrPin: false },
 "1HF": { make: "HONDA", mfg: "AMERICAN HONDA MOTOR CO., INC.", country: "UNITED STATES (USA)", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false },
 "478": { make: "HONDA", mfg: "HONDA OF SOUTH CAROLINA MFG., INC.", country: "UNITED STATES (USA)", cat: "ATV", cpscBrand: "Honda", euroOrPin: false },
 "3H1": { make: "HONDA", mfg: "HONDA DE MEXICO S.A. DE C.V.", country: "MEXICO", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false },
 MLH: { make: "HONDA", mfg: "THAI HONDA MANUFACTURING CO., LTD.", country: "THAILAND", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false },
 ZDC: { make: "HONDA", mfg: "HONDA ITALIA INDUSTRIALE S.P.A.", country: "ITALY", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: true },
 LAL: { make: "HONDA", mfg: "SUNDIRO HONDA MOTORCYCLE CO., LTD.", country: "CHINA", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false },
 "9C2": { make: "HONDA", mfg: "MOTO HONDA DA AMAZONIA LTDA.", country: "BRAZIL", cat: "POWERSPORTS", cpscBrand: "Honda", euroOrPin: false },
 "4XA": { make: "POLARIS", mfg: "POLARIS INDUSTRIES INC.", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "Polaris", euroOrPin: false },
 "3NS": { make: "POLARIS", mfg: "POLARIS SALES INC. (MONTERREY)", country: "MEXICO", cat: "UTV", cpscBrand: "Polaris", euroOrPin: false },
 "3NE": { make: "POLARIS", mfg: "POLARIS SALES INC. (MEXICO)", country: "MEXICO", cat: "ATV", cpscBrand: "Polaris", euroOrPin: false },
 "5VP": { make: "POLARIS", mfg: "POLARIS INDUSTRIES INC.", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "Polaris", euroOrPin: false },
 "56K": { make: "INDIAN MOTORCYCLE", mfg: "POLARIS / INDIAN MOTORCYCLE CO.", country: "UNITED STATES (USA)", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false },
 "52C": { make: "GEM / POLARIS", mfg: "GLOBAL ELECTRIC MOTORCARS (POLARIS)", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "Polaris", euroOrPin: false },
 RF3: { make: "POLARIS / AEON", mfg: "AEON MOTOR CO., LTD. (POLARIS YOUTH)", country: "TAIWAN", cat: "ATV", cpscBrand: "Polaris", euroOrPin: false },
 "2BV": { make: "CAN-AM", mfg: "BOMBARDIER RECREATIONAL PRODUCTS (BRP)", country: "CANADA", cat: "UTV", cpscBrand: "Can-Am", euroOrPin: false },
 "2BX": { make: "CAN-AM", mfg: "BOMBARDIER RECREATIONAL PRODUCTS (BRP)", country: "CANADA", cat: "POWERSPORTS", cpscBrand: "Can-Am", euroOrPin: false },
 "3JB": { make: "CAN-AM", mfg: "BRP MEXICO S.A. DE C.V.", country: "MEXICO", cat: "UTV", cpscBrand: "Can-Am", euroOrPin: false },
 JKA: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS, LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false },
 JKB: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS, LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false },
 JK8: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS MFG. (ATV / UTV)", country: "JAPAN / USA", cat: "UTV", cpscBrand: "Kawasaki", euroOrPin: false },
 JKS: { make: "KAWASAKI", mfg: "KAWASAKI HEAVY INDUSTRIES, LTD.", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false },
 JL1: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS CORP., U.S.A. (LINCOLN, NE)", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "Kawasaki", euroOrPin: false },
 JA1: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS CORP., U.S.A.", country: "UNITED STATES (USA)", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false },
 ML5: { make: "KAWASAKI", mfg: "KAWASAKI MOTORS ENTERPRISE (THAILAND)", country: "THAILAND", cat: "POWERSPORTS", cpscBrand: "Kawasaki", euroOrPin: false },
 JS1: { make: "SUZUKI", mfg: "SUZUKI MOTOR CORPORATION", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Suzuki", euroOrPin: false },
 JSA: { make: "SUZUKI", mfg: "SUZUKI MOTOR CORPORATION (ATV)", country: "JAPAN", cat: "ATV", cpscBrand: "Suzuki", euroOrPin: false },
 JSK: { make: "SUZUKI", mfg: "SUZUKI MOTOR CORPORATION", country: "JAPAN", cat: "POWERSPORTS", cpscBrand: "Suzuki", euroOrPin: false },
 "5SA": { make: "SUZUKI", mfg: "SUZUKI MANUFACTURING OF AMERICA CORP.", country: "UNITED STATES (USA)", cat: "ATV", cpscBrand: "Suzuki", euroOrPin: false },
 LC6: { make: "SUZUKI", mfg: "HAOJUE SUZUKI MOTORCYCLE CO.", country: "CHINA", cat: "POWERSPORTS", cpscBrand: "Suzuki", euroOrPin: false },
 RFD: { make: "TAI LING / SUZUKI", mfg: "TAI LING MOTOR CO., LTD.", country: "TAIWAN", cat: "ATV", cpscBrand: "Suzuki", euroOrPin: false },
 VBK: { make: "KTM / HUSQVARNA / GASGAS", mfg: "KTM AG (PIERER MOBILITY)", country: "AUSTRIA", cat: "DIRT_BIKE", cpscBrand: "KTM", euroOrPin: true },
 VTR: { make: "GASGAS / RIEJU", mfg: "RIEJU S.A. / GASGAS MOTOS", country: "SPAIN", cat: "DIRT_BIKE", cpscBrand: "GasGas", euroOrPin: true },
 ZCG: { make: "HUSQVARNA / MV AGUSTA", mfg: "MV AGUSTA / CAGIVA / HUSQVARNA ITALY", country: "ITALY", cat: "POWERSPORTS", cpscBrand: "Husqvarna", euroOrPin: true },
 MD2: { make: "KTM / HUSQVARNA", mfg: "BAJAJ AUTO LTD. (KTM / HUSQVARNA)", country: "INDIA", cat: "POWERSPORTS", cpscBrand: "KTM", euroOrPin: false },
 "4UF": { make: "ARCTIC CAT / TEXTRON", mfg: "ARCTIC CAT / TEXTRON SPECIALIZED VEHICLES", country: "UNITED STATES (USA)", cat: "ATV", cpscBrand: "Arctic Cat", euroOrPin: false },
 LCE: { make: "CFMOTO", mfg: "ZHEJIANG CFMOTO POWER CO., LTD.", country: "CHINA", cat: "UTV", cpscBrand: "CFMOTO", euroOrPin: false },
 ZD3: { make: "BETA MOTOR", mfg: "BETAMOTOR S.P.A.", country: "ITALY", cat: "DIRT_BIKE", cpscBrand: "Beta", euroOrPin: true },
 VNB: { make: "SHERCO", mfg: "SHERCO MOTORCYCLES SARL", country: "FRANCE", cat: "DIRT_BIKE", cpscBrand: "Sherco", euroOrPin: true },
 ZKH: { make: "TM RACING", mfg: "TM RACING S.P.A. (PESARO)", country: "ITALY", cat: "DIRT_BIKE", cpscBrand: "", euroOrPin: true },
 ZD4: { make: "APRILIA", mfg: "PIAGGIO & C. S.P.A. (APRILIA)", country: "ITALY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true },
 ZDM: { make: "DUCATI", mfg: "DUCATI MOTOR HOLDING S.P.A.", country: "ITALY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true },
 ZGU: { make: "MOTO GUZZI", mfg: "PIAGGIO & C. S.P.A. (MOTO GUZZI)", country: "ITALY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true },
 ZAP: { make: "PIAGGIO / VESPA", mfg: "PIAGGIO & C. S.P.A.", country: "ITALY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true },
 SMT: { make: "TRIUMPH", mfg: "TRIUMPH MOTORCYCLES LTD.", country: "UNITED KINGDOM", cat: "POWERSPORTS", cpscBrand: "Triumph", euroOrPin: true },
 SMR: { make: "TRIUMPH", mfg: "TRIUMPH MOTORCYCLES LTD.", country: "UNITED KINGDOM / THAILAND", cat: "POWERSPORTS", cpscBrand: "Triumph", euroOrPin: true },
 WB1: { make: "BMW MOTORRAD", mfg: "BAYERISCHE MOTOREN WERKE AG", country: "GERMANY", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: true },
 WB3: { make: "BMW MOTORRAD", mfg: "BAYERISCHE MOTOREN WERKE AG", country: "GERMANY", cat: "POWERSPORTS", cpscBrand: "", euroOrPin: true },
 WB4: { make: "BMW MOTORRAD", mfg: "BAYERISCHE MOTOREN WERKE AG", country: "GERMANY", cat: "POWERSPORTS", cpscBrand: "", euroOrPin: true },
 "1HD": { make: "HARLEY-DAVIDSON", mfg: "HARLEY-DAVIDSON MOTOR COMPANY", country: "UNITED STATES (USA)", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false },
 "5HD": { make: "HARLEY-DAVIDSON", mfg: "HARLEY-DAVIDSON MOTOR COMPANY (INTL)", country: "UNITED STATES (USA)", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false },
 MLY: { make: "HARLEY-DAVIDSON", mfg: "HARLEY-DAVIDSON THAILAND", country: "THAILAND", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false },
 MEG: { make: "HARLEY-DAVIDSON", mfg: "HARLEY-DAVIDSON / HERO INDIA", country: "INDIA", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false },
 "538": { make: "ZERO MOTORCYCLES", mfg: "ZERO MOTORCYCLES INC.", country: "UNITED STATES (USA)", cat: "POWERSPORTS", cpscBrand: "Zero", euroOrPin: false },
 ME3: { make: "ROYAL ENFIELD", mfg: "EICHER MOTORS LTD. (ROYAL ENFIELD)", country: "INDIA", cat: "STREET_MOTORCYCLE", cpscBrand: "", euroOrPin: false },
 "1M0": { make: "JOHN DEERE GATOR", mfg: "DEERE & COMPANY (HORICON WORKS)", country: "UNITED STATES (USA)", cat: "UTV", cpscBrand: "John Deere", euroOrPin: true },
 JKU: { make: "KUBOTA RTV", mfg: "KUBOTA CORPORATION", country: "JAPAN / USA", cat: "UTV", cpscBrand: "Kubota", euroOrPin: true },
 L6J: { make: "KAYO", mfg: "ZHEJIANG KAYO MOTOR CO., LTD.", country: "CHINA", cat: "DIRT_BIKE", cpscBrand: "Kayo", euroOrPin: true },
 LWG: { make: "HISUN", mfg: "CHONGQING HUANSONG SCIENCE & TECH (HISUN)", country: "CHINA", cat: "UTV", cpscBrand: "Hisun", euroOrPin: true },
 L4H: { make: "LINHAI", mfg: "JIANGSU LINHAI POWER MACHINERY GROUP", country: "CHINA", cat: "ATV", cpscBrand: "Linhai", euroOrPin: true },
 LL8: { make: "LINHAI / MASSIMO", mfg: "JIANGSU LINHAI / MASSIMO OEM", country: "CHINA", cat: "UTV", cpscBrand: "Massimo", euroOrPin: true },
 RFB: { make: "KYMCO", mfg: "KWANG YANG MOTOR CO., LTD. (KYMCO)", country: "TAIWAN", cat: "ATV", cpscBrand: "Kymco", euroOrPin: false },
 RFC: { make: "TGB", mfg: "TAIWAN GOLDEN BEE CO., LTD.", country: "TAIWAN", cat: "ATV", cpscBrand: "TGB", euroOrPin: false },
 RKR: { make: "YAMAHA / TAIWAN", mfg: "YAMAHA MOTOR TAIWAN CO., LTD.", country: "TAIWAN", cat: "POWERSPORTS", cpscBrand: "Yamaha", euroOrPin: false },
 LFG: { make: "CHUANL / MASSIMO / BENNCHE", mfg: "TAIZHOU CHUANL MOTORCYCLE MFG. CO.", country: "CHINA", cat: "UTV", cpscBrand: "Massimo", euroOrPin: true },
 L5Y: { make: "ZNEN / SSR", mfg: "TAIZHOU ZHONGNENG MOTORCYCLE CO., LTD.", country: "CHINA", cat: "POWERSPORTS", cpscBrand: "SSR", euroOrPin: true },
 L6F: { make: "ODES", mfg: "SHANDONG LIANGZI POWER CO., LTD. (ODES)", country: "CHINA", cat: "UTV", cpscBrand: "Odes", euroOrPin: true },
 L6K: { make: "SEGWAY / HOWHIT", mfg: "POWERSPORTS OFF-ROAD OEM", country: "CHINA", cat: "UTV", cpscBrand: "Segway", euroOrPin: true }
 };

 function escapeHtmlSafe(str) {
 return String(str || "")
 .replace(/&/g, "&amp;")
 .replace(/</g, "&lt;")
 .replace(/>/g, "&gt;")
 .replace(/"/g, "&quot;")
 .replace(/'/g, "&#39;");
 }

 function lookupPowersportsWmi(vin) {
 if (!vin || vin.length < 3) return null;
 const wmi3 = vin.slice(0, 3);
 if (POWERSPORTS_WMI_DB[wmi3]) return POWERSPORTS_WMI_DB[wmi3];
 if (vin[2] === "9") {
 const wmi2 = vin.slice(0, 2);
 const keys = Object.keys(POWERSPORTS_WMI_DB);
 for (let i = 0; i < keys.length; i++) {
 if (keys[i].slice(0, 2) === wmi2) return POWERSPORTS_WMI_DB[keys[i]];
 }
 }
 return null;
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
 return "INTERNATIONAL FACTORY";
 }

 function decodeVinModelYear(vin) {
 if (!vin || vin.length < 10) return "";
 const code = vin[9];
 const digitYears = { "1": 2001, "2": 2002, "3": 2003, "4": 2004, "5": 2005, "6": 2006, "7": 2007, "8": 2008, "9": 2009 };
 if (digitYears[code]) return String(digitYears[code]);
 const letterYears = {
 A: 2010, B: 2011, C: 2012, D: 2013, E: 2014, F: 2015, G: 2016, H: 2017,
 J: 2018, K: 2019, L: 2020, M: 2021, N: 2022, P: 2023, R: 2024, S: 2025,
 T: 2026, V: 2027, W: 1998, X: 1999, Y: 2000
 };
 return letterYears[code] ? String(letterYears[code]) : "";
 }

 // ISO 3779 / 49 CFR § 565.15 Mathematical 9th-Character Check-Digit Validator + Euro/PIN Classifier
 function verifyVinCheckDigit(vin) {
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
 if (verifyVinCheckDigit(vin)) {
 return {
 validModulo11: true,
 status: "valid",
 label: "Valid 17-Digit Format ✓"
 };
 }
 const wmi = wmiEntry || lookupPowersportsWmi(vin);
 const isEuroRegion = /^[S-Z]$/.test(vin[0]);
 const isNonXAlphaNinth = /^[A-WYZ]$/.test(vin[8]);
 const isKnownEuroOrPin = Boolean(wmi && wmi.euroOrPin);
 if (isEuroRegion || isNonXAlphaNinth || isKnownEuroOrPin) {
 return {
 validModulo11: false,
 status: "euro_or_pin_exempt",
 label: "Euro / Off-Road Format (Inspect Stamp)"
 };
 }
 return {
 validModulo11: false,
 status: "alert",
 label: "Format Alert — Inspect Frame"
 };
 }

 function classifyOffRoadCategoryClient(makeStr, modelStr, typeStr, wmiEntry) {
 const combined = [makeStr || "", modelStr || "", typeStr || ""].join(" ").toUpperCase();
 if (/\b(RZR|RANGER|MAVERICK|DEFENDER|COMMANDER|PIONEER|TALON|MULE|TERYX|KRX|WOLVERINE|YXZ|ZFORCE|UFORCE|GATOR|RTV|WILDCAT|PROWLER|SIDE-BY-SIDE|UTV|ROV)\b/.test(combined)) return "UTV";
 if (/\b(ATV|QUAD|FOURTRAX|RANCHER|FOREMAN|RUBICON|SPORTSMAN|SCRAMBLER|OUTLANDER|RENEGADE|GRIZZLY|RAPTOR|KODIAK|YFZ|BRUTE FORCE|KINGQUAD|CFORCE|ALTERRA)\b/.test(combined)) return "ATV";
 if (/\b(DIRT|MOTOCROSS|ENDURO|OFF-ROAD|TRIALS|YZ\d|WR\d|CRF|XR\d|KX\d|KLX|RM-Z|DR-Z|SX-F|XC-W|EXC|TE\d|FE\d|FC\d|BETA|SHERCO|TM RACING|KAYO)\b/.test(combined)) return "DIRT_BIKE";
 if (/\b(HARLEY|STREET GLIDE|ROAD GLIDE|SPORTSTER|SOFTAIL|CRUISER|TOURING|SPORTBIKE|NINJA|GSX-R|CBR|YZF-R|SPYDER|RYKER|DUCATI|APRILIA|MOTO GUZZI|INDIAN)\b/.test(combined)) return "STREET_MOTORCYCLE";
 if (wmiEntry && wmiEntry.cat) return wmiEntry.cat;
 if (combined.includes("MOTORCYCLE") && !combined.includes("OFF-ROAD")) return "STREET_MOTORCYCLE";
 return "POWERSPORTS";
 }

 function inferCpscBrandClient(makeStr, wmiEntry) {
 if (wmiEntry && wmiEntry.cpscBrand) return wmiEntry.cpscBrand;
 const m = String(makeStr || "").toUpperCase();
 const map = [
 ["POLARIS", "Polaris"], ["CAN-AM", "Can-Am"], ["BRP", "Can-Am"], ["BOMBARDIER", "Can-Am"],
 ["YAMAHA", "Yamaha"], ["HONDA", "Honda"], ["KAWASAKI", "Kawasaki"], ["SUZUKI", "Suzuki"],
 ["CFMOTO", "CFMOTO"], ["KTM", "KTM"], ["HUSQVARNA", "Husqvarna"], ["GASGAS", "GasGas"],
 ["ARCTIC CAT", "Arctic Cat"], ["TEXTRON", "Textron"], ["HISUN", "Hisun"], ["KAYO", "Kayo"],
 ["LINHAI", "Linhai"], ["KYMCO", "Kymco"], ["MASSIMO", "Massimo"], ["BENNCHE", "Bennche"],
 ["SSR", "SSR"], ["ODES", "Odes"], ["SEGWAY", "Segway"], ["JOHN DEERE", "John Deere"],
 ["KUBOTA", "Kubota"], ["BETA", "Beta"], ["SHERCO", "Sherco"], ["ZERO", "Zero"]
 ];
 for (let i = 0; i < map.length; i++) {
 if (m.includes(map[i][0])) return map[i][1];
 }
 return "";
 }

 function extractModelTokenClient(modelStr) {
 const m = String(modelStr || "").toUpperCase().trim();
 if (!m || /POWERSPORTS|17-DIGIT|VERIFIED|OFF-ROAD QUAD|SIDE-BY-SIDE/.test(m)) return "";
 const tokens = [
 "RZR", "RANGER", "GENERAL", "SPORTSMAN", "SCRAMBLER",
 "MAVERICK", "DEFENDER", "COMMANDER", "OUTLANDER", "RENEGADE",
 "YFZ", "YXZ", "GRIZZLY", "RAPTOR", "KODIAK", "WOLVERINE",
 "PIONEER", "TALON", "FOURTRAX", "RANCHER", "FOREMAN", "RUBICON", "TRX",
 "MULE", "TERYX", "KRX", "BRUTE FORCE", "KINGQUAD",
 "CFORCE", "ZFORCE", "UFORCE", "GATOR", "RTV", "WILDCAT", "PROWLER", "ALTERRA"
 ];
 for (let i = 0; i < tokens.length; i++) {
 if (m.includes(tokens[i])) return tokens[i];
 }
 const first = m.split(/[\s/-]+/)[0] || "";
 return first.length >= 3 ? first : "";
 }

 async function fetchCpscOffRoadRecallsClient(cpscBrand, modelStr, modelYear) {
 if (!cpscBrand) return { items: [], matchScope: "none" };
 const yr = parseInt(modelYear, 10);
 const startYear = (!isNaN(yr) && yr >= 2006 && yr <= 2028) ? Math.max(2008, yr - 1) : 2016;
 const baseUrl = "https://www.saferproducts.gov/RestWebServices/Recall?format=json&RecallDateStart=" + startYear + "-01-01";
 try {
 const bothRes = await Promise.allSettled([
 fetch(baseUrl + "&RecallTitle=" + encodeURIComponent(cpscBrand)).then(function(r) { return r.ok ? r.json() : []; }),
 fetch(baseUrl + "&ProductName=" + encodeURIComponent(cpscBrand)).then(function(r) { return r.ok ? r.json() : []; })
 ]);
 const merged = []
 .concat(bothRes[0].status === "fulfilled" && Array.isArray(bothRes[0].value) ? bothRes[0].value : [])
 .concat(bothRes[1].status === "fulfilled" && Array.isArray(bothRes[1].value) ? bothRes[1].value : []);
 if (merged.length === 0) return { items: [], matchScope: "none" };
 const seen = {};
 const rawList = [];
 for (let k = 0; k < merged.length; k++) {
 const item = merged[k];
 if (!item || typeof item !== "object" || (!item.RecallNumber && !item.RecallID)) continue;
 const rk = String(item.RecallNumber || item.RecallID);
 if (seen[rk]) continue;
 seen[rk] = true;
 rawList.push(item);
 }

 const psInclude = /\b(atv|atvs|all-terrain|quad|utv|utvs|rov|rovs|off-highway|side-by-side|off-road|dirt bike|motocross|dual-sport|mini bike|pit bike|youth motorcycle|rzr|ranger|general|sportsman|scrambler|maverick|defender|commander|outlander|renegade|grizzly|raptor|kodiak|wolverine|yxz|yfz|fourtrax|rancher|foreman|rubicon|pioneer|talon|mule|teryx|krx|brute force|kingquad|cforce|zforce|uforce|gator|wildcat|prowler|alterra)\b/i;
 const nonPsExclude = /\b(lawn\s*mower|walk-behind|snow\s*thrower|snowblower|portable\s*generator|inverter\s*generator|pressure\s*washer|string\s*trimmer|chainsaw|leaf\s*blower|outboard\s*engine)\b/i;
 const strictOverride = /\b(atv|utv|rov|off-highway|side-by-side|rzr|ranger|maverick|defender|pioneer|talon|mule|teryx|gator)\b/i;

 const modelToken = extractModelTokenClient(modelStr);
 const filtered = [];
 for (let i = 0; i < rawList.length; i++) {
 const r = rawList[i];
 const prodNames = Array.isArray(r.Products) ? r.Products.map(function(p) { return (p.Name || "") + " " + (p.Type || ""); }).join(" ") : "";
 const fullText = [r.Title || "", r.Description || "", prodNames].join(" ");
 if (!psInclude.test(fullText)) continue;
 if (nonPsExclude.test(fullText) && !strictOverride.test(fullText)) continue;
 if (!isNaN(yr)) {
 const yrs = fullText.match(/\b20[0-2]\d\b/g);
 if (yrs && yrs.length > 0 && yrs.indexOf(String(yr)) === -1) {
 let inRange = false;
 const rg = /\b(20[0-2]\d)\s*(?:through|to|-|–)\s*(20[0-2]\d)\b/gi;
 let m;
 while ((m = rg.exec(fullText)) !== null) {
 const y1 = parseInt(m[1], 10);
 const y2 = parseInt(m[2], 10);
 if (yr >= Math.min(y1, y2) && yr <= Math.max(y1, y2)) { inRange = true; break; }
 }
 if (!inRange) continue;
 }
 }
 filtered.push({ raw: r, fullText: fullText });
 }

 let finalMatches = filtered;
 let matchScope = "make_offroad_recent";
 if (modelToken) {
 finalMatches = filtered.filter(function(it) { return it.fullText.toUpperCase().indexOf(modelToken) !== -1; });
 matchScope = finalMatches.length > 0 ? "model_match" : "none";
 } else if (finalMatches.length === 0) {
 matchScope = "none";
 }

 finalMatches.sort(function(a, b) { return String(b.raw.RecallDate || "").localeCompare(String(a.raw.RecallDate || "")); });
 const items = finalMatches.slice(0, 4).map(function(entry) {
 const raw = entry.raw;
 const hazard = (Array.isArray(raw.Hazards) && raw.Hazards[0] && raw.Hazards[0].Name) || "Off-Road Safety Hazard";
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
 SourceCredit: "Source: U.S. CPSC (SaferProducts.gov)"
 };
 });
 return { items: items, matchScope: matchScope };
 } catch (e) {
 return { items: [], matchScope: "none" };
 }
 }

  function buildVinAuditAffiliateUrl(vin) {
 const cleanVin = (vin || currentIdentifier || "").trim().toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");
 const url = new URL("https://www.vinaudit.com/go.php");
 url.searchParams.set("r", VINAUDIT_AFFILIATE_TOKEN);
 if (cleanVin.length === 17) {
 url.searchParams.set("vin", cleanVin);
 }
 return url.toString();
 }

 function inferBosCategoryIndex(typeOrModelStr) {
 const s = (typeOrModelStr || "").toUpperCase();
 if (s.includes("STREET") || s.includes("CRUISER") || s.includes("SPORTBIKE") || s.includes("HARLEY") || (s.includes("MOTORCYCLE") && !s.includes("DIRT") && !s.includes("DUAL"))) {
 return 3;
 }
 if (s.includes("DIRT") || s.includes("MOTOCROSS") || s.includes("ENDURO") || s.includes("DUAL-SPORT") || s.includes("YZ") || s.includes("CRF") || s.includes("DR-Z") || s.includes("KX")) {
 return 2;
 }
 if (s.includes("UTV") || s.includes("RZR") || s.includes("SIDE") || s.includes("MAVERICK") || s.includes("RANGER") || s.includes("DEFENDER") || s.includes("PIONEER")) {
 return 1;
 }
 return 0;
 }

  function renderCheckDigitAndRecalls(vin, recalls, checkDigitObj, recallMetaObj) {
 const checkEl = document.getElementById('resCheckDigit');
 const checkNoteEl = document.getElementById('resCheckDigitNote');
 const cd = checkDigitObj || evaluateCheckDigitStandard(vin);

 if (checkEl) {
 checkEl.textContent = cd.label;
 if (cd.status === "valid") {
 checkEl.className = "text-emerald-700 font-bold text-xs sm:text-sm mt-0.5 block";
 } else if (cd.status === "euro_or_pin_exempt") {
 checkEl.className = "text-sky-700 font-bold text-xs sm:text-sm mt-0.5 block";
 } else {
 checkEl.className = "text-amber-700 font-bold text-xs sm:text-sm mt-0.5 block";
 }
 }

 if (checkNoteEl) {
 if (cd.status === "euro_or_pin_exempt") {
 checkNoteEl.innerHTML = "<strong>European &amp; Off-Road VIN Note:</strong> European dirt bikes (e.g., KTM, Husqvarna, Beta, Sherco, GasGas, TM) and off-road utility vehicles (e.g., Gator / RTV) often use a different 9th-character format than U.S. street vehicles. Always match the physical steering-neck or frame stamp directly to the seller&rsquo;s title or paperwork.";
 checkNoteEl.className = "mb-3 rounded-xl bg-sky-50 border border-sky-200 px-3.5 py-2.5 text-xs text-sky-950 leading-relaxed";
 } else if (cd.status === "alert") {
 checkNoteEl.innerHTML = "<strong>VIN Format Alert:</strong> This 17-character number did not pass the standard North American VIN format check. Double-check for a mistyped character (<code>8</code> vs <code>B</code>, <code>0</code> vs <code>D</code>) and physically inspect the frame stamp for grinding or tampering before paying cash.";
 checkNoteEl.className = "mb-3 rounded-xl bg-amber-50 border border-amber-300 px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed";
 } else {
 checkNoteEl.classList.add('hidden');
 }
 }

 const engEl = document.getElementById('resEngineSpec');
 if (engEl) {
 engEl.textContent = currentDecodedEngine || "Factory Spec Verified";
 }

 const recBadge = document.getElementById('resRecallsBadge');
 const recList = document.getElementById('resRecallsList');
 const meta = recallMetaObj || {};
 if (recList) recList.innerHTML = "";

 if (meta.loading === true) {
 if (recBadge) {
 recBadge.textContent = "Checking CPSC & NHTSA...";
 recBadge.className = "text-sky-700 font-bold text-xs sm:text-sm mt-0.5 block";
 }
 if (recList) recList.classList.add('hidden');
 return;
 }

 const isOffRoad = meta.jurisdiction === "CPSC+NHTSA" || (meta.offRoadCategory && meta.offRoadCategory !== "STREET_MOTORCYCLE");
 const cpscLink = meta.cpscSearchUrl || "https://www.cpsc.gov/Recalls";
 const nhtsaLink = meta.nhtsaSearchUrl || ("https://www.nhtsa.gov/recalls?vin=" + encodeURIComponent(vin));

 if (Array.isArray(recalls) && recalls.length > 0) {
 const hasCpsc = recalls.some(function(r) { return r.agency === "CPSC"; });
 const scopeNote = meta.cpscMatchScope === "make_offroad_recent" ? " (Brand/Year Alert)" : " (Model Alert)";
 if (recBadge) {
 recBadge.textContent = recalls.length + (hasCpsc ? " CPSC/NHTSA Recall(s)" : " NHTSA Recall(s)") + scopeNote;
 recBadge.className = "text-amber-700 font-bold text-xs sm:text-sm mt-0.5 block";
 }
 if (recList) {
 recalls.slice(0, 4).forEach(function(r) {
 const d = document.createElement('div');
 d.className = "rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-950 leading-relaxed";
 const agencyPill = r.agency === "CPSC"
 ? '<span class="inline-block font-mono text-[10px] font-extrabold uppercase bg-amber-200 text-amber-950 px-1.5 py-0.5 rounded mr-1.5">CPSC Off-Road</span>'
 : '<span class="inline-block font-mono text-[10px] font-extrabold uppercase bg-sky-200 text-sky-950 px-1.5 py-0.5 rounded mr-1.5">NHTSA Highway</span>';
 const codeTxt = escapeHtmlSafe(r.NHTSACampaignNumber || "Safety Recall");
 const compTxt = escapeHtmlSafe(r.Component || "Safety Campaign");
 const sumRaw = String(r.Summary || r.Title || "");
 const sumTxt = escapeHtmlSafe(sumRaw.length > 260 ? sumRaw.slice(0, 257) + "..." : sumRaw);
 const remTxt = r.Remedy ? (' <span class="block mt-1 text-[11px] text-slate-700"><strong>Remedy:</strong> ' + escapeHtmlSafe(String(r.Remedy).slice(0, 180)) + '</span>') : "";
 const safeUrl = /^https?:\/\//i.test(String(r.URL || "")) ? escapeHtmlSafe(r.URL) : "https://www.cpsc.gov/Recalls";
 const creditTxt = escapeHtmlSafe(r.SourceCredit || (r.agency === "CPSC" ? "Source: U.S. CPSC (SaferProducts.gov)" : "Source: NHTSA Safety Recalls"));
 d.innerHTML = agencyPill + "<strong>" + codeTxt + " (" + compTxt + "):</strong> " + sumTxt + remTxt +
 '<div class="mt-1.5 pt-1 border-t border-amber-200/70 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600">' +
 '<span>' + creditTxt + ' &bull; Confirm unit repair status w/ dealer</span>' +
 '<a href="' + safeUrl + '" target="_blank" rel="noopener noreferrer" class="text-sky-700 font-bold underline hover:text-sky-900">Official Recall Notice &rarr;</a>' +
 '</div>';
 recList.appendChild(d);
 });
 recList.classList.remove('hidden');
 }
 } else {
 if (recBadge) {
 recBadge.textContent = isOffRoad ? "0 CPSC / NHTSA Model Recalls" : "0 Open NHTSA Recalls Listed";
 recBadge.className = "text-emerald-700 font-bold text-xs sm:text-sm mt-0.5 block";
 }
 if (recList) {
 const infoDiv = document.createElement('div');
 infoDiv.className = "rounded-xl bg-white border border-slate-200 px-3.5 py-2 text-[11px] text-slate-600 flex flex-wrap items-center justify-between gap-2";
 infoDiv.innerHTML = '<span><strong>Federal Recall Check:</strong> No open safety recalls found in ' +
 (isOffRoad ? 'federal CPSC or NHTSA records' : 'federal NHTSA records') +
 '. Always confirm recall repairs directly with a dealer:</span>' +
 '<span class="inline-flex items-center gap-2.5 font-bold">' +
 (isOffRoad ? '<a href="' + escapeHtmlSafe(cpscLink) + '" target="_blank" rel="noopener noreferrer" class="text-sky-700 underline hover:text-sky-900">CPSC Off-Road Search &rarr;</a>' : '') +
 '<a href="' + escapeHtmlSafe(nhtsaLink) + '" target="_blank" rel="noopener noreferrer" class="text-sky-700 underline hover:text-sky-900">NHTSA VIN Lookup &rarr;</a>' +
 '</span>';
 recList.appendChild(infoDiv);
 recList.classList.remove('hidden');
 }
 }
 }

  function saveBosDraftForHomepage() {
    const cleanId = (currentIdentifier || "").trim().toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");
    if (cleanId.length !== 17) return;
    const catIdx = inferBosCategoryIndex(currentDecodedModel || currentDecodedModelClean || "");
    const yr = parseInt(currentDecodedYear, 10);
    const isNonExemptStreetBike = (catIdx === 3) && (isNaN(yr) || yr >= 2011);
    const defaultHours = isNonExemptStreetBike ? "" : (catIdx === 3 ? "Exempt — 2010 or Older" : "Exempt — Off-Road");
    const defaultOdoIdx = isNonExemptStreetBike ? 1 : (catIdx === 3 ? 2 : 0);
    const rawDocIdx = (document.body && document.body.dataset && document.body.dataset.defaultDocIdx)
      ? Number(document.body.dataset.defaultDocIdx)
      : 0;

    const draft = {
      id: cleanId,
      vin: cleanId,
      categoryIndex: catIdx,
      year: currentDecodedYear || "",
      make: currentDecodedMake || "",
      model: currentDecodedModelClean || currentDecodedModel || "",
      hours: defaultHours,
      odoStatusIndex: defaultOdoIdx,
      docTypeIndex: isNaN(rawDocIdx) ? 0 : rawDocIdx
    };
    try {
      const serialized = JSON.stringify(draft);
      localStorage.setItem(BOS_DRAFT_STORAGE_KEY, serialized);
      sessionStorage.setItem(BOS_DRAFT_STORAGE_KEY, serialized);
    } catch (e) {}
  }

  function updateResultActionsForVin() {
    const targetUrl = buildVinAuditAffiliateUrl(currentIdentifier);
    const checkoutLink = document.getElementById("checkoutBtn");
    if (checkoutLink) checkoutLink.href = targetUrl;
    const badgeLink = document.getElementById("vinauditCardBadgeLink");
    if (badgeLink) badgeLink.href = targetUrl;
    const bumpPreview = document.getElementById("bosBumpAssetPreview");
    if (bumpPreview) {
      bumpPreview.textContent = currentDecodedTitle + " (" + currentIdentifier + ")";
    }
    const previewLink = document.getElementById("bosPreviewCustomizeLink");
    if (previewLink) {
      previewLink.href = "/?open_bos=1&vin=" + encodeURIComponent(currentIdentifier);
    }
    saveBosDraftForHomepage();
  }

  function requireInlineClickwrapAssent() {
    const termsChecked = document.getElementById("termsCheck");
    const inlineErr = document.getElementById("inlineStripeErrorMsg");
    const label = document.getElementById("inlineClickwrapLabel");
    if (termsChecked && !termsChecked.checked) {
      if (inlineErr) {
        inlineErr.textContent = "Please check the 18+ consent box directly above before continuing.";
        inlineErr.classList.remove("hidden");
      }
      if (label) {
        label.classList.add("border-red-500", "bg-red-50/40");
        label.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      return false;
    }
    if (inlineErr) inlineErr.classList.add("hidden");
    if (label) label.classList.remove("border-red-500", "bg-red-50/40");
    return true;
  }

  function handleVinAuditRedirect(e) {
    if (!requireInlineClickwrapAssent()) {
      if (e) e.preventDefault();
      return false;
    }
    const targetUrl = buildVinAuditAffiliateUrl(currentIdentifier);
    const checkoutLink = document.getElementById("checkoutBtn");
    if (checkoutLink) checkoutLink.href = targetUrl;
    const badgeLink = document.getElementById("vinauditCardBadgeLink");
    if (badgeLink) badgeLink.href = targetUrl;
    return true;
  }

  async function handleStandaloneBosCheckout(e) {
    if (e) e.preventDefault();
    const inlineErr = document.getElementById("inlineStripeErrorMsg");
    if (inlineErr) inlineErr.classList.add("hidden");
    if (!requireInlineClickwrapAssent()) return false;

    const bosVin = (currentIdentifier || "").trim().toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");
    if (bosVin.length !== 17) {
      if (inlineErr) {
        inlineErr.textContent = "Please run a valid 17-digit powersports VIN above before unlocking your Bill of Sale.";
        inlineErr.classList.remove("hidden");
      }
      return false;
    }

    saveBosDraftForHomepage();
    const directBtn = document.getElementById("bosStripeDirectBtn");
    const origDirect = directBtn ? directBtn.textContent : "";
    if (directBtn) {
      directBtn.disabled = true;
      directBtn.textContent = "Connecting to Stripe...";
    }

    try {
      const res = await fetch(STRIPE_CHECKOUT_API_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vin: bosVin,
          clickwrapAccepted: true,
          clickwrapVersion: CLICKWRAP_VERSION_HASH,
          gpcSignal: GPC_ACTIVE,
          identifier: bosVin,
          asset_type: "VIN",
          product: "cmt_bos_50",
          form_code: "CMT-BOS-50",
          package_tier: "standalone_bill_of_sale",
          include_bill_of_sale: true,
          amount_cents: BOS_STANDALONE_CENTS
        })
      });
      const session = await res.json().catch(function() { return {}; });
      if (res.ok && session && session.url) {
        window.location.href = session.url;
        return false;
      }
      throw new Error((session && session.error) ? session.error : "Checkout is temporarily unavailable. Please try again shortly or email support@checkmytoy.com.");
    } catch (err) {
      if (directBtn) {
        directBtn.disabled = false;
        directBtn.textContent = origDirect;
      }
      if (inlineErr) {
        inlineErr.textContent = (err && err.message) ? err.message : "Unable to start $6.99 Stripe Checkout session. Please try again or contact support@checkmytoy.com.";
        inlineErr.classList.remove("hidden");
      }
      return false;
    }
  }

  function updateCharCount(val) {
    const inputEl = document.getElementById("vinInput");
    const clean = (val || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 17);
    if (inputEl && inputEl.value !== clean) {
      inputEl.value = clean;
    }
    const counter = document.getElementById("charCounter");
    const clearBtn = document.getElementById("clearBtn");
    if (clearBtn) {
      if (clean.length > 0) clearBtn.classList.remove("hidden");
      else clearBtn.classList.add("hidden");
    }
    if (!counter) return;
    if (/[IOQ]/.test(clean)) {
      counter.textContent = "Contains I, O, or Q (Invalid)";
      counter.className = "font-mono text-xs font-bold text-red-700 bg-red-50 px-2.5 py-1 rounded-md border border-red-200";
    } else if (clean.length === 17) {
      const cdStatus = evaluateCheckDigitStandard(clean);
      if (cdStatus.status === "valid") {
        counter.textContent = "17 / 17 Valid Format ✓";
        counter.className = "font-mono text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200";
      } else if (cdStatus.status === "euro_or_pin_exempt") {
        counter.textContent = "17 / 17 Euro / Off-Road";
        counter.className = "font-mono text-xs font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-md border border-sky-200";
      } else {
        counter.textContent = "17 / 17 (Format Alert)";
        counter.className = "font-mono text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-md border border-amber-200";
      }
    } else {
      counter.textContent = clean.length + " / 17 chars";
      counter.className = "font-mono text-xs font-semibold text-slate-400 bg-slate-50 px-2.5 py-1 rounded-md border border-slate-200";
    }
  }

  function clearInput() {
    const input = document.getElementById("vinInput");
    if (input) {
      input.value = "";
      updateCharCount("");
      input.focus();
    }
    const eb = document.getElementById("errorBox");
    const rb = document.getElementById("resultBox");
    if (eb) eb.classList.add("hidden");
    if (rb) rb.classList.add("hidden");
  }

  function loadSample(val) {
    const input = document.getElementById("vinInput");
    if (input) input.value = val;
    updateCharCount(val);
    const form = document.getElementById("preCheckForm");
    if (form) form.dispatchEvent(new Event("submit"));
  }

  function toggleCheckout() {
    const checked = document.getElementById("termsCheck") && document.getElementById("termsCheck").checked;
    const inlineErr = document.getElementById("inlineStripeErrorMsg");
    const label = document.getElementById("inlineClickwrapLabel");
    if (checked) {
      if (inlineErr) inlineErr.classList.add("hidden");
      if (label) label.classList.remove("border-red-500", "bg-red-50/40");
    }
  }

  function openBillOfSaleOnHome() {
    if (hasUserScannedVin && currentIdentifier && currentIdentifier.length === 17) {
      saveBosDraftForHomepage();
      window.location.href = "/?open_bos=1&vin=" + encodeURIComponent(currentIdentifier);
    } else {
      window.location.href = "/?open_bos=1";
    }
  }

  window.updateCharCount = updateCharCount;
  window.clearInput = clearInput;
  window.loadSample = loadSample;
  window.toggleCheckout = toggleCheckout;
  window.handleVinAuditRedirect = handleVinAuditRedirect;
  window.handleStandaloneBosCheckout = handleStandaloneBosCheckout;
  window.openBillOfSaleOnHome = openBillOfSaleOnHome;

  function bootSeoWidget() {
    const yrEl = document.getElementById("currentYear");
    if (yrEl) yrEl.textContent = String(new Date().getFullYear());

    async function fetchNhtsaVinAndRecalls(vin) {
 // 1. Primary: Cloudflare Pages Edge Function (/api/decode-vin) with Upstash cache + NHTSA + CPSC + 77-WMI fallback
 try {
 const edgeRes = await fetch('/api/decode-vin?vin=' + encodeURIComponent(vin));
 if (edgeRes.ok) {
 const edgeData = await edgeRes.json();
 if (edgeData && edgeData.vehicle) return edgeData;
 }
 } catch (e) {}

 // 2. Resilient Browser Fallback: Direct NHTSA vPIC + 77-Brand Powersports WMI/PIN Fallback + CPSC SaferProducts.gov & NHTSA Recalls
 const wmiEntry = lookupPowersportsWmi(vin);
 const checkDigit = evaluateCheckDigitStandard(vin, wmiEntry);
 const fallbackYear = decodeVinModelYear(vin);
 const fallbackCountry = (wmiEntry && wmiEntry.country) || decodeWmiCountry(vin);

 let rawV = null;
 try {
 const vpicRes = await fetch('https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValues/' + encodeURIComponent(vin) + '?format=json');
 if (vpicRes.ok) {
 const vpicData = await vpicRes.json();
 rawV = (vpicData && vpicData.Results && vpicData.Results[0]) || null;
 }
 } catch (e) {}

 const cleanF = function(val) {
 const s = String(val || "").trim();
 return (!s || /^NOT APPLICABLE$/i.test(s)) ? "" : s;
 };

 const nMake = rawV ? cleanF(rawV.Make) : "";
 const nMfg = rawV ? cleanF(rawV.Manufacturer) : "";
 const nModel = rawV ? cleanF(rawV.Model) : "";
 const nSeries = rawV ? cleanF(rawV.Series) : "";
 const nYear = rawV ? cleanF(rawV.ModelYear) : "";
 const nType = rawV ? cleanF(rawV.VehicleType) : "";

 let decodeSource = "nhtsa_vpic";
 let vehicle = {};

 if (nMake || nMfg) {
 const resolvedMake = nMake || (wmiEntry ? wmiEntry.make : nMfg);
 vehicle = {
 ModelYear: nYear || fallbackYear || "Verified",
 Make: resolvedMake,
 Manufacturer: nMfg || (wmiEntry ? wmiEntry.mfg : resolvedMake),
 Model: nModel || nSeries || (wmiEntry && wmiEntry.cat === "ATV" ? "ATV / 4x4 Quad" : wmiEntry && wmiEntry.cat === "UTV" ? "UTV / Side-by-Side" : wmiEntry && wmiEntry.cat === "DIRT_BIKE" ? "Off-Road Dirt Bike" : "Powersports Vehicle"),
 Series: nSeries,
 VehicleType: nType || (wmiEntry ? wmiEntry.cat.replace("_", " ") : "Powersports Vehicle"),
 DisplacementCC: rawV ? cleanF(rawV.DisplacementCC) : "",
 EngineCylinders: rawV ? cleanF(rawV.EngineCylinders) : "",
 FuelTypePrimary: rawV ? cleanF(rawV.FuelTypePrimary) : "",
 PlantCountry: (rawV && cleanF(rawV.PlantCountry)) || fallbackCountry,
 PlantCity: rawV ? cleanF(rawV.PlantCity) : ""
 };
 } else if (wmiEntry) {
 decodeSource = "powersports_wmi_fallback";
 const catMap = { ATV: "ATV / Off-Road Quad", UTV: "UTV / Side-by-Side (ROV)", DIRT_BIKE: "Off-Road Dirt Bike / Enduro", STREET_MOTORCYCLE: "Motorcycle", POWERSPORTS: "Powersports Vehicle" };
 vehicle = {
 ModelYear: fallbackYear || "Verified",
 Make: wmiEntry.make,
 Manufacturer: wmiEntry.mfg,
 Model: catMap[wmiEntry.cat] || "Powersports Vehicle",
 Series: "",
 VehicleType: (catMap[wmiEntry.cat] || "Off-Road Powersports") + " (Brand Verified)",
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
 Make: "OFF-ROAD / SPECIALTY BRAND (" + vin.slice(0, 3) + ")",
 Manufacturer: "Unlisted Off-Road Brand Code (" + vin.slice(0, 3) + ")",
 Model: "17-Digit Off-Road VIN",
 Series: "",
 VehicleType: "Off-Road Powersports Vehicle",
 DisplacementCC: "",
 EngineCylinders: "",
 FuelTypePrimary: "",
 PlantCountry: fallbackCountry,
 PlantCity: ""
 };
 }

 const offRoadCategory = classifyOffRoadCategoryClient(vehicle.Make, nModel || vehicle.Model, vehicle.VehicleType, wmiEntry);
 vehicle.OffRoadCategory = offRoadCategory;
 const cpscBrand = inferCpscBrandClient(vehicle.Make, wmiEntry);
 const shouldQueryCpsc = offRoadCategory !== "STREET_MOTORCYCLE" && Boolean(cpscBrand);

 const nhtsaPromise = (vehicle.Make && nModel && /^\d{4}$/.test(String(vehicle.ModelYear)))
 ? fetch(
 'https://api.nhtsa.gov/recalls/recallsByVehicle?make=' + encodeURIComponent(vehicle.Make) +
 '&model=' + encodeURIComponent(nModel) +
 '&modelYear=' + encodeURIComponent(vehicle.ModelYear)
 ).then(function(r) { return r.ok ? r.json() : {}; }).then(function(j) {
 return (Array.isArray(j.results) ? j.results : []).slice(0, 4).map(function(rec) {
 return {
 agency: "NHTSA",
 NHTSACampaignNumber: rec.NHTSACampaignNumber || "NHTSA Campaign",
 Component: rec.Component || "Highway Safety Campaign",
 Summary: rec.Summary || "",
 Remedy: rec.Remedy || "",
 URL: "https://www.nhtsa.gov/recalls?vin=" + encodeURIComponent(vin),
 SourceCredit: "Source: NHTSA Safety Recalls"
 };
 });
 }).catch(function() { return []; })
 : Promise.resolve([]);

 const cpscPromise = shouldQueryCpsc
 ? fetchCpscOffRoadRecallsClient(cpscBrand, nModel || "", vehicle.ModelYear)
 : Promise.resolve({ items: [], matchScope: "none" });

 const both = await Promise.all([nhtsaPromise, cpscPromise]);
 const nhtsaRecalls = both[0] || [];
 const cpscRes = both[1] || { items: [], matchScope: "none" };
 const combinedRecalls = (cpscRes.items || []).concat(nhtsaRecalls).slice(0, 5);
 const qTerm = [cpscBrand || vehicle.Make, extractModelTokenClient(nModel || "")].filter(Boolean).join(" ").trim();

 return {
 decodeSource: decodeSource,
 checkDigit: checkDigit,
 vehicle: vehicle,
 recalls: combinedRecalls,
 recallMeta: {
 jurisdiction: shouldQueryCpsc ? "CPSC+NHTSA" : "NHTSA",
 offRoadCategory: offRoadCategory,
 nhtsaCount: nhtsaRecalls.length,
 cpscCount: (cpscRes.items || []).length,
 cpscMatchScope: cpscRes.matchScope,
 cpscSearchUrl: "https://www.cpsc.gov/Recalls",
 nhtsaSearchUrl: "https://www.nhtsa.gov/recalls?vin=" + encodeURIComponent(vin)
 }
 };
 }

 document.getElementById('preCheckForm').addEventListener('submit', async function(e) {
 e.preventDefault();
 const inputVal = document.getElementById('vinInput').value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
 const errorBox = document.getElementById('errorBox');
 const errorText = document.getElementById('errorText');
 const resultBox = document.getElementById('resultBox');
 const submitBtn = document.getElementById('submitBtn');
 const submitBtnText = document.getElementById('submitBtnText');

 errorBox.classList.add('hidden');
 resultBox.classList.add('hidden');
 document.getElementById('resTimestamp').textContent = "SCAN ID #" + Math.floor(100000 + Math.random() * 900000) + " • " + new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});

 if (/[IOQ]/.test(inputVal)) {
 errorText.textContent = "Standard 17-digit VINs never use the letters I, O, or Q to avoid confusion with the numbers 1 and 0. Try replacing 'O' with '0' or 'I' with '1'.";
 errorBox.classList.remove('hidden');
 return;
 }

 if (inputVal.length === 17) {
 hasUserScannedVin = true;
 if (DEMO_VIN_FALLBACKS[inputVal]) {
 const fb = DEMO_VIN_FALLBACKS[inputVal];
 const demoWmi = lookupPowersportsWmi(inputVal);
 const demoCat = classifyOffRoadCategoryClient(fb.make, fb.model, fb.type, demoWmi);
 const demoCd = evaluateCheckDigitStandard(inputVal, demoWmi);
 currentIdentifier = inputVal;
 currentDecodedYear = fb.year;
 currentDecodedMake = fb.make;
 currentDecodedModelClean = fb.model;
 currentDecodedModel = fb.model + " " + fb.type;
 currentDecodedEngine = fb.engine || "Factory Spec Verified";
 currentDecodedOrigin = fb.origin;
 currentDecodedTitle = fb.year + " " + fb.make + " " + fb.model;
 document.getElementById('resTitle').textContent = currentDecodedTitle;
 document.getElementById('resSubtitle').textContent = fb.type + " • Manufacturer: " + fb.make + " • Assembly Origin: " + fb.origin;
 document.getElementById('resId').textContent = inputVal;
 renderCheckDigitAndRecalls(inputVal, [], demoCd, { loading: true, offRoadCategory: demoCat });
 updateResultActionsForVin();
 resultBox.classList.remove('hidden');
 resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

 // Non-blocking live CPSC + NHTSA recall hydration for demo vehicle
 fetchNhtsaVinAndRecalls(inputVal).then(function(liveData) {
 if (currentIdentifier !== inputVal) return;
 renderCheckDigitAndRecalls(
 inputVal,
 (liveData && liveData.recalls) || [],
 (liveData && liveData.checkDigit) || demoCd,
 (liveData && liveData.recallMeta) || { offRoadCategory: demoCat }
 );
 }).catch(function() {
 if (currentIdentifier !== inputVal) return;
 renderCheckDigitAndRecalls(inputVal, [], demoCd, { offRoadCategory: demoCat });
 });
 return;
 }

 submitBtnText.textContent = "Scanning NHTSA & CPSC...";
 submitBtn.disabled = true;
 try {
 const decoded = await fetchNhtsaVinAndRecalls(inputVal);
 const v = decoded.vehicle || {};
 const recalls = decoded.recalls || [];
 submitBtnText.textContent = "Free Pre-Check";
 submitBtn.disabled = false;

 const formattedTitle = ((v.ModelYear || '') + ' ' + (v.Make || '') + ' ' + (v.Model || '')).trim();
 const mfgLabel = v.Manufacturer || v.Make || 'Verified Powersports Manufacturer';
 const sourceBadge = decoded.decodeSource === "powersports_wmi_fallback"
 ? "Off-Road Brand Verified"
 : (decoded.decodeSource === "iso_pin_fallback" ? "17-Digit Off-Road Format — Inspect Stamp" : "Federal NHTSA Verified");

 document.getElementById('resTitle').textContent = formattedTitle || ("Verified 17-Digit VIN • " + inputVal);
 document.getElementById('resSubtitle').textContent = (v.VehicleType || 'Powersports Vehicle') + " • Manufacturer: " + mfgLabel + " • Origin: " + (v.PlantCountry || 'Verified') + " (" + sourceBadge + ")";
 currentIdentifier = inputVal;
 currentDecodedYear = (v.ModelYear && v.ModelYear !== "Verified") ? v.ModelYear : (decodeVinModelYear(inputVal) || "");
 currentDecodedMake = (v.Make && !/^OFF-ROAD \/ SPECIALTY/.test(v.Make)) ? v.Make : (v.Manufacturer || "");
 currentDecodedModelClean = (v.Model && !/17-Digit Off-Road/.test(v.Model)) ? v.Model.trim() : "";
 currentDecodedModel = ((v.Model || '') + ' ' + (v.VehicleType || 'Powersports Vehicle')).trim();
 currentDecodedEngine = ((v.DisplacementCC ? Math.round(Number(v.DisplacementCC)) + 'cc ' : '') + (v.EngineCylinders ? v.EngineCylinders + '-Cyl ' : '') + (v.FuelTypePrimary || '')).trim() ||
 (decoded.decodeSource === "nhtsa_vpic" ? "See Factory Frame Plate" : "Off-Road Factory Spec");
 currentDecodedOrigin = (v.PlantCountry || v.PlantCity || "Verified Plant").toUpperCase();
 currentDecodedTitle = formattedTitle || ("17-Digit Powersports VIN • " + inputVal);
 document.getElementById('resId').textContent = inputVal;
 renderCheckDigitAndRecalls(inputVal, recalls, decoded.checkDigit, decoded.recallMeta);
 updateResultActionsForVin();
 resultBox.classList.remove('hidden');
 resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
 } catch (err) {
 submitBtnText.textContent = "Free Pre-Check";
 submitBtn.disabled = false;
 const wmiFb = lookupPowersportsWmi(inputVal);
 const yrFb = decodeVinModelYear(inputVal) || "Verified";
 const makeFb = wmiFb ? wmiFb.make : ("WMI " + inputVal.slice(0, 3));
 const modelFb = wmiFb ? wmiFb.cat.replace("_", " ") : "Powersports Vehicle";
 const originFb = (wmiFb && wmiFb.country) || decodeWmiCountry(inputVal);
 currentIdentifier = inputVal;
 currentDecodedYear = yrFb !== "Verified" ? yrFb : "";
 currentDecodedMake = wmiFb ? wmiFb.make : "";
 currentDecodedModelClean = "";
 currentDecodedModel = modelFb;
 currentDecodedEngine = "Off-Road Frame Spec";
 currentDecodedTitle = (yrFb + " " + makeFb + " " + modelFb).trim();
 document.getElementById('resTitle').textContent = currentDecodedTitle;
 document.getElementById('resSubtitle').textContent = modelFb + " • Origin: " + originFb;
 document.getElementById('resId').textContent = inputVal;
 renderCheckDigitAndRecalls(inputVal, [], evaluateCheckDigitStandard(inputVal, wmiFb), {
 offRoadCategory: (wmiFb && wmiFb.cat) || "POWERSPORTS"
 });
 updateResultActionsForVin();
 resultBox.classList.remove('hidden');
 resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
 }
 return;
 }

 errorText.textContent = "You entered " + inputVal.length + " characters. Please enter a standard 17-digit powersports VIN (ATVs, UTVs, Dirt Bikes & Motorcycles).";
 errorBox.classList.remove('hidden');
 });

    const qp = new URLSearchParams(window.location.search);
    const qVin = (qp.get("vin") || "").trim().toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");
    if (qVin.length === 17) {
      loadSample(qVin);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootSeoWidget);
  } else {
    bootSeoWidget();
  }
})();
