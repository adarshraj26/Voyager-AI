export interface ArrivalHubStation {
  type: "Rail" | "Airport" | "Bus Stand" | "Road";
  name: string;
  codeOrArea: string;
  bestForZone: string;
  lastMileTip: string;
}

export interface ArrivalHubGuide {
  destinationLabel: string;
  originSummary: string;
  recommendedHubs: ArrivalHubStation[];
  lastMileOptions: string[];
  earlyCheckInTip: string;
  rentalAndIdNote: string;
}

export function getIndiaArrivalHubGuide(params: {
  destination: string;
  originCity?: string;
  arrivalTransportMode?: string;
  startingZone?: string;
  zoneNightsBreakdown?: Array<{ zone: string; nights: number }>;
}): ArrivalHubGuide {
  const dest = params.destination.toLowerCase();
  const origin = params.originCity?.trim() || "Your city";
  const mode = params.arrivalTransportMode?.trim() || "Train / Flight";
  const firstZone =
    params.zoneNightsBreakdown?.[0]?.zone ||
    params.startingZone ||
    "Main Zone";
  const zoneLower = `${firstZone} ${params.destination}`.toLowerCase();

  const originSummary = `${origin} → ${params.destination} via ${mode} (First base: ${firstZone})`;

  if (dest.includes("goa")) {
    const isSouthFirst = zoneLower.includes("south") || zoneLower.includes("colva") || zoneLower.includes("palolem") || zoneLower.includes("varca");
    return {
      destinationLabel: "Goa Arrival & Last-Mile Hub",
      originSummary,
      recommendedHubs: [
        {
          type: "Rail",
          name: isSouthFirst ? "Madgaon Junction (MAO)" : "Thivim (THVM) / Karmali (KRMI)",
          codeOrArea: isSouthFirst ? "Margao · South Goa" : "Mapusa / Old Goa · North",
          bestForZone: isSouthFirst
            ? "South Goa (Colva, Varca, Benaulim, Palolem)"
            : "North Goa (Baga, Calangute, Anjuna, Assagao)",
          lastMileTip: isSouthFirst
            ? "Prepaid taxi counter outside Madgaon exits (~₹350–₹900 depending on beach) or KTC shuttle buses to Margao Stand."
            : "Thivim is 25–35 mins to North beaches (~₹500–₹750 taxi); avoid boarding from Madgaon if staying in North Goa.",
        },
        {
          type: "Airport",
          name: isSouthFirst ? "Goa International — Dabolim (GOI)" : "Manohar International — Mopa (GOX)",
          codeOrArea: isSouthFirst ? "Vasco · Central/South" : "Pernem · North Goa",
          bestForZone: isSouthFirst ? "South & Central Goa" : "North Goa beaches & Assagao",
          lastMileTip:
            "Use the official Prepaid Taxi booth or GoaMiles app inside arrival gates (fixed fare card prevents surge pricing).",
        },
        {
          type: "Bus Stand",
          name: isSouthFirst ? "Margao KTC Bus Stand" : "Mapusa / Panjim Kadamba Terminal",
          codeOrArea: isSouthFirst ? "Fatorda, South Goa" : "North / Panjim",
          bestForZone: "Overnight sleeper coaches from Mumbai, Pune & Bengaluru",
          lastMileTip:
            "Morning sleepers typically drop 6–8 AM. Grab a rental scooty near the terminal or book GoaMiles to your hotel.",
        },
      ],
      lastMileOptions: [
        "Rental Scooty (₹350–₹500/day, fuel excluded): Best value for Goa lanes — check lights, brakes & click video of existing scratches at pickup.",
        "GoaMiles App & Yellow-Black Prepaid Taxis: Goa doesn't run Ola/Uber reliably; use GoaMiles or airport/station prepaid counters.",
        "KTC EV Shuttle Buses: Connects Dabolim/Mopa airports to Panjim, Margao, and Calangute on set timings.",
      ],
      earlyCheckInTip:
        "Most Konkan trains & overnight Volvos arrive between 06:30–09:00 AM while hotel check-in is 12:00–13:00 PM. Drop luggage at reception, freshen up, and have South Indian breakfast + filter coffee or visit a morning heritage spot nearby.",
      rentalAndIdNote:
        "Carry an original physical Driving Licence + helmet for scooty rentals (white-plate private bikes are illegal to rent — always insist on a yellow-on-black commercial plate).",
    };
  }

  if (dest.includes("jaipur") || dest.includes("udaipur") || dest.includes("rajasthan")) {
    return {
      destinationLabel: "Rajasthan Rail, Air & Last-Mile Hub",
      originSummary,
      recommendedHubs: [
        {
          type: "Rail",
          name: dest.includes("udaipur") ? "Udaipur City (UDZ)" : "Jaipur Junction (JP)",
          codeOrArea: "Central city rail hub",
          bestForZone: "Old City, MI Road, Bani Park & Lake Pichola",
          lastMileTip: "Metro (Jaipur), Uber/Ola autos, and prepaid booths are right outside Main Exit Gate 1.",
        },
        {
          type: "Airport",
          name: dest.includes("udaipur") ? "Maharana Pratap Airport (UDR)" : "Jaipur International (JAI)",
          codeOrArea: dest.includes("udaipur") ? "Dabok (~22 km)" : "Sanganer (~12 km)",
          bestForZone: "All city zones",
          lastMileTip: "Uber/Ola Intercity and airport prepaid cabs reach Old City in 25–40 mins (~₹300–₹750).",
        },
        {
          type: "Bus Stand",
          name: dest.includes("udaipur") ? "Udiapole Bus Stand" : "Sindhi Camp ISBT",
          codeOrArea: "Central Bus Terminal",
          bestForZone: "RSRTC Volvo & private sleepers from Delhi / Ahmedabad",
          lastMileTip: "Sindhi Camp connects directly to Jaipur Metro Pink Line — skip touts outside the gate.",
        },
      ],
      lastMileOptions: [
        "Jaipur Metro & E-Rickshaws inside Walled City gates cut through Bapu/Johari Bazaar traffic easily.",
        "Uber / Ola Auto & Cab work reliably across Jaipur and Udaipur.",
        "Full-day hired cab (~₹1,800–₹2,400) works best when combining Amber Fort + Nahargarh + Jaigarh.",
      ],
      earlyCheckInTip:
        "Delhi–Jaipur trains and overnight Volvos often land before 08:30 AM. Drop bags at your stay and start with iconic morning kachori/lassi or early-gate fort visits before noon heat.",
      rentalAndIdNote:
        "Keep DigiLocker or original Aadhaar handy for hotel check-ins and heritage monument student/Indian ID ticket counters.",
    };
  }

  if (dest.includes("kerala") || dest.includes("munnar") || dest.includes("alleppey") || dest.includes("kochi")) {
    return {
      destinationLabel: "Kerala Coast & Hills Arrival Hub",
      originSummary,
      recommendedHubs: [
        {
          type: "Rail",
          name: "Ernakulam Junction (ERS) / Town (ERN) · Alappuzha (ALLP)",
          codeOrArea: "Kochi / Alleppey Corridor",
          bestForZone: "Fort Kochi, Munnar hill climb & Backwaters",
          lastMileTip: "Kochi Water Metro & Metro Rail connect Ernakulam hubs smoothly to Fort Kochi ferries.",
        },
        {
          type: "Airport",
          name: "Cochin International Airport (COK)",
          codeOrArea: "Nedumbassery",
          bestForZone: "Gateway for Fort Kochi, Munnar (3.5–4h drive) & Alleppey (2h)",
          lastMileTip: "Pre-booked Kerala hill cab or KSRTC AC low-floor airport buses to Ernakulam/Fort Kochi.",
        },
        {
          type: "Bus Stand",
          name: "Vyttila Mobility Hub",
          codeOrArea: "Kochi",
          bestForZone: "Munnar & Thekkady KSRTC buses",
          lastMileTip: "Catch early-morning KSRTC hill buses to Munnar to enjoy mist views before afternoon clouds.",
        },
      ],
      lastMileOptions: [
        "Dedicated hill-experienced cab recommended for Munnar/Thekkady hairpin bends.",
        "Kochi Water Metro + Ferries cost ~₹20–₹40 and beat road bridges to Fort Kochi.",
      ],
      earlyCheckInTip:
        "If landing early at COK before heading up to Munnar, stop near Athirappilly or Neriamangalam spice stalls for appam & stew on the way up.",
      rentalAndIdNote:
        "Keep offline Google Maps downloaded for Munnar tea estate stretches where 4G fades.",
    };
  }

  if (dest.includes("manali") || dest.includes("shimla") || dest.includes("kasol") || dest.includes("rishikesh") || dest.includes("ladakh")) {
    return {
      destinationLabel: "Himalayan Arrival & Mountain Transit Hub",
      originSummary,
      recommendedHubs: [
        {
          type: "Bus Stand",
          name: dest.includes("rishikesh")
            ? "Rishikesh ISBT / Nepali Farm"
            : "Manali Volvo Private Stand / Aut Tunnel Drop",
          codeOrArea: "Main Valley Gateway",
          bestForZone: firstZone,
          lastMileTip: "Overnight Delhi/Chandigarh Volvos reach 06:00–09:00 AM; use local union autos/cabs to reach Tapovan or Old Manali.",
        },
        {
          type: "Rail",
          name: dest.includes("rishikesh")
            ? "Yog Nagari Rishikesh (YNRK) / Haridwar (HW)"
            : "Chandigarh (CDG) / Joginder Nagar",
          codeOrArea: "Nearest Major Railhead",
          bestForZone: "Train + shared cab/bus connection",
          lastMileTip: "Pre-book HRTC / UTC bus or verified taxi union transfers cleanly after station exit.",
        },
      ],
      lastMileOptions: [
        "Local Taxi Union fixed-rate cards are standard in Himachal/Ladakh/Rishikesh (Uber/Ola generally do not operate inside hill towns).",
        "Two-wheeler rentals require hill-riding confidence and valid physical Driving Licence.",
      ],
      earlyCheckInTip:
        "Mountain overnight buses arrive early (around 6–8 AM). Use your hotel's luggage room, layer up in warm fleece, and grab hot chai/paratha overlooking the valley until room handover.",
      rentalAndIdNote:
        "Carry 2 photocopies + original Aadhaar/ID for Inner Line / Rohtang / Atal Tunnel checkpoints where applicable.",
    };
  }

  // Generic India Smart Fallback
  return {
    destinationLabel: `${params.destination} Arrival & Last-Mile Guide`,
    originSummary,
    recommendedHubs: [
      {
        type: "Rail",
        name: `Main IRCTC Junction serving ${params.destination}`,
        codeOrArea: "Verify station code on IRCTC/NTES",
        bestForZone: firstZone,
        lastMileTip: "Use official station prepaid auto/taxi counters or app cabs right outside the main concourse.",
      },
      {
        type: "Airport",
        name: `Nearest Domestic Airport to ${params.destination}`,
        codeOrArea: "Check terminal arrival pickup zone",
        bestForZone: "All trip zones",
        lastMileTip: "Compare airport prepaid taxi fare against Uber/Ola pickup zones inside arrivals.",
      },
    ],
    lastMileOptions: [
      `Planned arrival mode: ${mode} from ${origin}.`,
      "Download offline Maps area for your first neighborhood and keep small UPI/cash ready for autos and luggage porters.",
    ],
    earlyCheckInTip:
      "If arriving in the morning before standard 12:00–13:00 check-in, message your accommodation in advance for complimentary luggage drop and explore a nearby café first.",
    rentalAndIdNote:
      "Carry original Government Photo ID (Aadhaar / Driving Licence / Passport) for hotel check-in and vehicle rentals.",
  };
}
