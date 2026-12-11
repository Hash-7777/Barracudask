// ==============================================================
// data/fish/pelagic.js
//
// Open-ocean pelagic predators — fast, wide-ranging saltwater
// hunters (tunas, billfish, mackerels, tarpon).
//
// Each habitat file appends its species to the shared HR.FISH atlas.
// Field shapes are documented in data/fish/registry.js. To add a fish,
// drop a new object into the matching habitat file — nothing else.
// ==============================================================

window.HR = window.HR || {};

HR.FISH = (HR.FISH || []).concat([
  {
    id: "atlantic-bluefin-tuna",
    common: "Atlantic Bluefin Tuna",
    scientific: "Thunnus thynnus",
    family: "Scombridae — tunas & mackerels",
    water: "saltwater",
    category: "pelagic",
    iucn: "LC",
    maxLengthCm: 458,
    maxWeightKg: 684,
    depthM: [
      0,
      985
    ],
    tempC: [
      3,
      30
    ],
    diet: "Herring, mackerel, sardines, squid, crustaceans",
    summary: "A giant, warm-blooded ocean sprinter that can top 600 kg and cross the Atlantic. Prized by anglers and sushi markets alike, it spawns in warm seas and feeds in cold northern waters.",
    angling: {
      methods: [
        "Trolling",
        "Chunking",
        "Live bait"
      ],
      baits: [
        "Mackerel",
        "Herring",
        "Squid"
      ],
      seasons: "Summer–autumn in the North Atlantic",
      difficulty: "Expert"
    },
    hotspots: [
      {
        name: "Gulf of Maine",
        lat: 43,
        lng: -68.5
      },
      {
        name: "Strait of Gibraltar",
        lat: 35.95,
        lng: -5.45
      },
      {
        name: "Nova Scotia shelf",
        lat: 44.5,
        lng: -60
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Trans-Atlantic spawning migration",
      note: "Spawns in the Gulf of Mexico and Mediterranean, then feeds in cold, rich northern waters — crossing the whole Atlantic in a year.",
      route: [
        {
          name: "Gulf of Mexico (spawning)",
          lat: 25,
          lng: -90,
          month: "Apr–Jun"
        },
        {
          name: "US East Coast",
          lat: 35,
          lng: -74
        },
        {
          name: "Gulf of Maine (feeding)",
          lat: 43,
          lng: -68.5,
          month: "Jul–Oct"
        },
        {
          name: "Mid-Atlantic crossing",
          lat: 45,
          lng: -40
        },
        {
          name: "Bay of Biscay",
          lat: 45.5,
          lng: -5
        },
        {
          name: "Strait of Gibraltar",
          lat: 35.95,
          lng: -5.45
        },
        {
          name: "Balearic Sea (spawning)",
          lat: 39.3,
          lng: 2.8,
          month: "May–Jul"
        }
      ]
    }
  },
  {
    id: "mahi-mahi",
    common: "Mahi-mahi (Dolphinfish)",
    scientific: "Coryphaena hippurus",
    family: "Coryphaenidae — dolphinfishes",
    water: "saltwater",
    category: "pelagic",
    iucn: "LC",
    maxLengthCm: 210,
    maxWeightKg: 40,
    depthM: [
      0,
      85
    ],
    tempC: [
      21,
      30
    ],
    diet: "Flying fish, squid, crustaceans, small pelagics",
    summary: "A dazzling green-gold speedster of warm seas. Fast-growing and acrobatic, mahi-mahi follow warm currents and floating debris where bait gathers.",
    angling: {
      methods: [
        "Trolling",
        "Casting to weed lines"
      ],
      baits: [
        "Ballyhoo",
        "Squid",
        "Poppers"
      ],
      seasons: "Warm months, warm currents",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "Florida Straits",
        lat: 25,
        lng: -80
      },
      {
        name: "Gulf Stream edge",
        lat: 30,
        lng: -78
      }
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Follows warm currents seasonally",
      note: "Not a fixed route — mahi track warm water and bait, shifting toward higher latitudes as seas warm in summer.",
      route: [
        {
          name: "Caribbean (winter)",
          lat: 18,
          lng: -75,
          month: "Winter"
        },
        {
          name: "Florida Straits",
          lat: 25,
          lng: -80
        },
        {
          name: "Gulf Stream",
          lat: 32,
          lng: -76
        },
        {
          name: "Carolinas (summer)",
          lat: 35,
          lng: -74.5,
          month: "Summer"
        }
      ]
    }
  },
  {
    id: "swordfish",
    common: "Swordfish",
    scientific: "Xiphias gladius",
    family: "Xiphiidae — swordfishes",
    water: "saltwater",
    category: "pelagic",
    iucn: "LC",
    maxLengthCm: 455,
    maxWeightKg: 650,
    depthM: [
      0,
      800
    ],
    tempC: [
      5,
      27
    ],
    diet: "Squid, mackerel, herring, lanternfish",
    summary: "A deep-diving, sword-nosed predator that hunts squid in the dark depths by day and rises toward the surface at night — a daily vertical migration of hundreds of metres.",
    angling: {
      methods: [
        "Deep-drop",
        "Night drifting"
      ],
      baits: [
        "Squid",
        "Mackerel",
        "Glow rigs"
      ],
      seasons: "Year-round in warm/temperate seas",
      difficulty: "Expert"
    },
    hotspots: [
      {
        name: "Florida deep drop",
        lat: 26,
        lng: -79.5
      },
      {
        name: "Strait of Messina",
        lat: 38.2,
        lng: 15.6
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Daily vertical migration + seasonal latitudinal shift",
      note: "Descends to 500–800 m to feed by day, rises at night; also moves toward temperate feeding grounds in warm months.",
      route: [
        {
          name: "Caribbean spawning waters",
          lat: 16,
          lng: -75,
          month: "Spring"
        },
        {
          name: "Gulf Stream",
          lat: 30,
          lng: -76
        },
        {
          name: "Grand Banks (feeding)",
          lat: 44,
          lng: -50,
          month: "Summer"
        }
      ]
    }
  },
  {
    id: "atlantic-mackerel",
    common: "Atlantic Mackerel",
    scientific: "Scomber scombrus",
    family: "Scombridae — tunas & mackerels",
    water: "saltwater",
    category: "pelagic",
    iucn: "LC",
    maxLengthCm: 60,
    maxWeightKg: 3.4,
    depthM: [
      0,
      1000
    ],
    tempC: [
      4,
      20
    ],
    diet: "Zooplankton, small fish, fish larvae",
    summary: "A fast, striped schooling fish that overwinters in deep water then floods inshore in huge shoals each spring to feed and spawn — a staple catch from piers and boats.",
    angling: {
      methods: [
        "Feathers/sabikis",
        "Spinning"
      ],
      baits: [
        "Feather lures",
        "Small metals"
      ],
      seasons: "Late spring–summer inshore",
      difficulty: "Beginner"
    },
    hotspots: [
      {
        name: "Celtic Sea",
        lat: 50,
        lng: -8
      },
      {
        name: "North Sea",
        lat: 56.5,
        lng: 2
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Deep overwintering → inshore spawning",
      note: "Overwinters near the shelf edge, then migrates inshore and northward to spawn and feed in spring and summer.",
      route: [
        {
          name: "Shelf-edge overwintering",
          lat: 48,
          lng: -10,
          month: "Winter"
        },
        {
          name: "Celtic Sea (spawning)",
          lat: 50,
          lng: -8,
          month: "Spring"
        },
        {
          name: "Irish Sea",
          lat: 53.5,
          lng: -5
        },
        {
          name: "North Sea (feeding)",
          lat: 56.5,
          lng: 2,
          month: "Summer"
        }
      ]
    }
  },
  {
    id: "yellowfin-tuna",
    common: "Yellowfin Tuna",
    scientific: "Thunnus albacares",
    family: "Scombridae — tunas & mackerels",
    water: "saltwater",
    category: "pelagic",
    iucn: "LC",
    maxLengthCm: 240,
    maxWeightKg: 200,
    depthM: [
      0,
      250
    ],
    tempC: [
      18,
      31
    ],
    diet: "Fish, squid, crustaceans",
    summary: "A sleek tropical tuna with bright yellow fins, roaming warm oceans worldwide in fast-moving schools — a premier light-tackle and longline target.",
    angling: {
      methods: [
        "Trolling",
        "Chunking",
        "Popping"
      ],
      baits: [
        "Ballyhoo",
        "Sardines",
        "Poppers"
      ],
      seasons: "Warm season, warm water",
      difficulty: "Advanced"
    },
    hotspots: [
      {
        name: "Gulf of Mexico",
        lat: 27,
        lng: -90
      },
      {
        name: "Eastern Pacific",
        lat: 10,
        lng: -110
      },
      {
        name: "Maldives",
        lat: 3.2,
        lng: 73.2
      }
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Wide tropical roaming",
      note: "Highly mobile across tropical seas following bait and temperature fronts; movements vary rather than following one fixed path.",
      route: [
        {
          name: "Eastern Pacific",
          lat: 10,
          lng: -110
        },
        {
          name: "Offshore fronts",
          lat: 15,
          lng: -125
        },
        {
          name: "Equatorial waters",
          lat: 2,
          lng: -140
        }
      ]
    }
  },
  {
    id: "atlantic-tarpon",
    common: "Atlantic Tarpon",
    scientific: "Megalops atlanticus",
    family: "Megalopidae — tarpons",
    water: "saltwater",
    category: "pelagic",
    iucn: "VU",
    maxLengthCm: 250,
    maxWeightKg: 161,
    depthM: [
      0,
      30
    ],
    tempC: [
      22,
      30
    ],
    diet: "Baitfish, crabs, shrimp",
    summary: "The 'silver king' — a giant, chrome-scaled gamefish famous for spectacular leaps. Tarpon can gulp air to survive low-oxygen water and follow warm coasts on seasonal runs.",
    angling: {
      methods: [
        "Live bait",
        "Fly fishing",
        "Sight casting"
      ],
      baits: [
        "Mullet",
        "Crabs",
        "Streamer flies"
      ],
      seasons: "Spring–summer coastal migration",
      difficulty: "Expert"
    },
    hotspots: [
      {
        name: "Florida Keys",
        lat: 24.7,
        lng: -81.4
      },
      {
        name: "Boca Grande, FL",
        lat: 26.7,
        lng: -82.3
      }
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Warm-season coastal migration",
      note: "Follows warming water along the Gulf and Atlantic coasts each spring and summer — a seasonal tendency rather than one fixed track.",
      route: [
        {
          name: "South Florida (winter)",
          lat: 25.2,
          lng: -80.9,
          month: "Winter"
        },
        {
          name: "Gulf coast run",
          lat: 27.5,
          lng: -83,
          month: "Spring"
        },
        {
          name: "Carolinas / Gulf (summer)",
          lat: 30,
          lng: -81.3,
          month: "Summer"
        }
      ]
    }
  },
  {
    id: "wahoo",
    common: "Wahoo",
    scientific: "Acanthocybium solandri",
    family: "Scombridae — tunas & mackerels",
    water: "saltwater",
    category: "pelagic",
    iucn: "LC",
    maxLengthCm: 250,
    maxWeightKg: 83,
    depthM: [
      0,
      20
    ],
    tempC: [
      20,
      29
    ],
    diet: "Fish, squid",
    summary: "One of the fastest fish in the sea, capable of bursts near 60 mph. A sleek, striped pelagic predator of warm oceans, prized for blistering runs and fine eating.",
    angling: {
      methods: [
        "High-speed trolling",
        "Wire-rig lures"
      ],
      baits: [
        "Ballyhoo",
        "Bullet lures",
        "Strip baits"
      ],
      seasons: "Warm months near structure",
      difficulty: "Advanced"
    },
    hotspots: [
      {
        name: "Bahamas / Gulf Stream",
        lat: 25.5,
        lng: -77.5
      },
      {
        name: "Cabo San Lucas",
        lat: 22.8,
        lng: -109.9
      }
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Follows warm currents & structure",
      note: "Wide-ranging in tropical and warm-temperate seas; movements track temperature fronts and bait rather than a fixed route.",
      route: [
        {
          name: "Tropical Atlantic",
          lat: 20,
          lng: -70
        },
        {
          name: "Gulf Stream edge",
          lat: 28,
          lng: -78
        },
        {
          name: "Warm-season high",
          lat: 33,
          lng: -76,
          month: "Summer"
        }
      ]
    }
  }
]);
