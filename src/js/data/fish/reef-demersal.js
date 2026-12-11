// ==============================================================
// data/fish/reef-demersal.js
//
// Reef & bottom (demersal) fish — structure-oriented species
// that hold to reefs, wrecks and the seabed.
//
// Each habitat file appends its species to the shared HR.FISH atlas.
// Field shapes are documented in data/fish/registry.js. To add a fish,
// drop a new object into the matching habitat file — nothing else.
// ==============================================================

window.HR = window.HR || {};

HR.FISH = (HR.FISH || []).concat([
  {
    id: "atlantic-cod",
    common: "Atlantic Cod",
    scientific: "Gadus morhua",
    family: "Gadidae — cods",
    water: "saltwater",
    category: "demersal",
    iucn: "VU",
    maxLengthCm: 200,
    maxWeightKg: 96,
    depthM: [
      0,
      600
    ],
    tempC: [
      0,
      20
    ],
    diet: "Fish, crabs, squid, worms",
    summary: "The cold-water bottom fish that built North Atlantic fisheries for centuries. Cod make dependable seasonal runs to traditional spawning grounds like Norway's Lofoten Islands.",
    angling: {
      methods: [
        "Bottom fishing",
        "Jigging"
      ],
      baits: [
        "Lugworm",
        "Squid",
        "Pirks"
      ],
      seasons: "Winter spawning runs",
      difficulty: "Beginner"
    },
    hotspots: [
      {
        name: "Lofoten Islands",
        lat: 68.2,
        lng: 13.6
      },
      {
        name: "Barents Sea",
        lat: 74,
        lng: 36
      },
      {
        name: "Georges Bank",
        lat: 41.5,
        lng: -67.5
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Barents Sea feeding → Lofoten spawning",
      note: "The famous 'skrei' run: mature cod leave the Barents Sea each winter to spawn along the Norwegian coast.",
      route: [
        {
          name: "Barents Sea (feeding)",
          lat: 74,
          lng: 36,
          month: "Summer"
        },
        {
          name: "Norwegian coast",
          lat: 70.5,
          lng: 20
        },
        {
          name: "Lofoten (spawning)",
          lat: 68.2,
          lng: 13.6,
          month: "Jan–Apr"
        }
      ]
    }
  },
  {
    id: "red-snapper",
    common: "Northern Red Snapper",
    scientific: "Lutjanus campechanus",
    family: "Lutjanidae — snappers",
    water: "saltwater",
    category: "reef",
    iucn: "VU",
    maxLengthCm: 100,
    maxWeightKg: 22,
    depthM: [
      10,
      190
    ],
    tempC: [
      15,
      27
    ],
    diet: "Fish, shrimp, crabs, squid",
    summary: "A prized reef fish of the Gulf of Mexico, holding tight to wrecks, reefs and rocky bottoms. Largely a homebody — it stays near structure rather than migrating.",
    angling: {
      methods: [
        "Bottom fishing",
        "Jigging"
      ],
      baits: [
        "Cut bait",
        "Squid",
        "Live pinfish"
      ],
      seasons: "Regulated open seasons (summer)",
      difficulty: "Beginner"
    },
    hotspots: [
      {
        name: "Gulf of Mexico reefs",
        lat: 28,
        lng: -90.5
      },
      {
        name: "Florida shelf",
        lat: 28.5,
        lng: -84.5
      }
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Reef-resident (site-attached)",
      note: "Adults stay close to reef and wreck structure for years — a good example of a fish that doesn't migrate.",
      route: []
    }
  },
  {
    id: "nassau-grouper",
    common: "Nassau Grouper",
    scientific: "Epinephelus striatus",
    family: "Serranidae — groupers",
    water: "saltwater",
    category: "reef",
    iucn: "CR",
    maxLengthCm: 120,
    maxWeightKg: 25,
    depthM: [
      0,
      100
    ],
    tempC: [
      22,
      30
    ],
    diet: "Fish, crabs, lobster, octopus",
    summary: "A Caribbean reef grouper famous for spawning aggregations — thousands gather at the same reef corners on winter full moons, a spectacle now carefully protected.",
    angling: {
      methods: [
        "Bottom fishing (catch & release where protected)"
      ],
      baits: [
        "Live bait",
        "Cut bait"
      ],
      seasons: "Protected during spawning aggregations",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "Bahamas reefs",
        lat: 24.5,
        lng: -76.5
      },
      {
        name: "Cayman Islands",
        lat: 19.3,
        lng: -81.2
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Short spawning-aggregation migrations",
      note: "Mostly reef-resident, but travels to traditional spawning-aggregation sites around the winter full moon.",
      route: [
        {
          name: "Home reef",
          lat: 24.2,
          lng: -76
        },
        {
          name: "Aggregation site (Bahamas)",
          lat: 24.5,
          lng: -76.5,
          month: "Dec–Feb full moon"
        }
      ]
    }
  },
  {
    id: "european-seabass",
    common: "European Seabass",
    scientific: "Dicentrarchus labrax",
    family: "Moronidae — temperate basses",
    water: "saltwater",
    category: "demersal",
    iucn: "LC",
    maxLengthCm: 103,
    maxWeightKg: 12,
    depthM: [
      0,
      100
    ],
    tempC: [
      8,
      24
    ],
    diet: "Baitfish, prawns, crabs, squid",
    summary: "A prized silver predator of European coasts and estuaries. Seabass move inshore to feed in warm months and retreat to deeper, milder water to spawn in winter.",
    angling: {
      methods: [
        "Lure fishing",
        "Surfcasting",
        "Fly fishing"
      ],
      baits: [
        "Sandeel lures",
        "Ragworm",
        "Surface plugs"
      ],
      seasons: "Late spring–autumn inshore",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "English Channel",
        lat: 50.2,
        lng: -3.5
      },
      {
        name: "Bay of Biscay",
        lat: 45.5,
        lng: -2.5
      }
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Inshore summer ↔ offshore winter spawning",
      note: "Gathers offshore in winter to spawn, then migrates inshore to estuaries and surf to feed through the warmer months.",
      route: [
        {
          name: "Offshore spawning (winter)",
          lat: 48.5,
          lng: -6,
          month: "Winter"
        },
        {
          name: "Channel approaches",
          lat: 49.8,
          lng: -3.5
        },
        {
          name: "Inshore feeding (summer)",
          lat: 50.6,
          lng: -2,
          month: "Summer"
        }
      ]
    }
  },
  {
    id: "great-barracuda",
    common: "Great Barracuda",
    scientific: "Sphyraena barracuda",
    family: "Sphyraenidae — barracudas",
    water: "saltwater",
    category: "reef",
    iucn: "LC",
    maxLengthCm: 200,
    maxWeightKg: 50,
    depthM: [0, 100],
    tempC: [20, 31],
    diet: "Fish: jacks, grunts, mullet, needlefish, small tunas; some squid",
    summary: "The silver torpedo of warm seas: a long-jawed ambush hunter that hangs motionless over reefs and flats, then strikes at up to 58 km/h. Found in tropical and subtropical waters worldwide, and a favourite light-tackle target on the flats.",
    angling: {
      methods: ["Casting tube lures", "Topwater plugs", "Live bait", "Fly fishing"],
      baits: ["Needlefish", "Ballyhoo", "Mullet", "Long green tube lures"],
      seasons: "All year in the tropics; best on the Florida flats in winter",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Florida Keys flats", lat: 24.55, lng: -81.4 },
      { name: "Great Bahama Bank", lat: 24.5, lng: -78.6 },
      { name: "Belize Barrier Reef", lat: 17.3, lng: -87.85 },
      { name: "Red Sea, Hurghada", lat: 27.25, lng: 33.95 },
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Resident reef and flats predator",
      note: "Adults keep to a home reef or flat; young grow up in mangroves and seagrass, then move out to reefs and deeper water as they grow.",
      route: [],
    },
  },
]);
