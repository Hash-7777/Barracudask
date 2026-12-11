// ==============================================================
// data/fish/diadromous.js
//
// Sea-run migrants — anadromous (river-born, sea-fed) and
// catadromous (sea-spawning) fish with true spawning migrations.
//
// Each habitat file appends its species to the shared HR.FISH atlas.
// Field shapes are documented in data/fish/registry.js. To add a fish,
// drop a new object into the matching habitat file — nothing else.
// ==============================================================

window.HR = window.HR || {};

HR.FISH = (HR.FISH || []).concat([
  {
    id: "atlantic-salmon",
    common: "Atlantic Salmon",
    scientific: "Salmo salar",
    family: "Salmonidae — salmon & trout",
    water: "anadromous",
    category: "anadromous",
    iucn: "NT",
    maxLengthCm: 150,
    maxWeightKg: 46,
    depthM: [
      0,
      210
    ],
    tempC: [
      1,
      20
    ],
    diet: "Insects & fry in rivers; herring, capelin, sand eels at sea",
    summary: "Born in cold rivers, it migrates to the open North Atlantic to grow, then finds its way back to its exact birth river to spawn — one of nature's great homing journeys.",
    angling: {
      methods: [
        "Fly fishing",
        "Spinning"
      ],
      baits: [
        "Flies",
        "Spoons",
        "Shrimp"
      ],
      seasons: "Spring & autumn river runs",
      difficulty: "Advanced"
    },
    hotspots: [
      {
        name: "Norwegian rivers",
        lat: 62.6,
        lng: 6.8
      },
      {
        name: "Scottish Highlands",
        lat: 57.7,
        lng: -4.1
      },
      {
        name: "Newfoundland",
        lat: 47.8,
        lng: -56
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "River-to-sea and home again (anadromous)",
      note: "Feeds off Greenland and the Norwegian Sea, then returns to its natal river to spawn.",
      route: [
        {
          name: "Natal river (Scotland)",
          lat: 57.7,
          lng: -4.1,
          month: "Smolt: spring"
        },
        {
          name: "Norwegian Sea feeding",
          lat: 68,
          lng: 2
        },
        {
          name: "West Greenland feeding",
          lat: 64,
          lng: -52,
          month: "1–3 yrs at sea"
        },
        {
          name: "Return crossing",
          lat: 60,
          lng: -25
        },
        {
          name: "Spawning river (return)",
          lat: 57.7,
          lng: -4.1,
          month: "Autumn"
        }
      ]
    }
  },
  {
    id: "sockeye-salmon",
    common: "Sockeye Salmon",
    scientific: "Oncorhynchus nerka",
    family: "Salmonidae — salmon & trout",
    water: "anadromous",
    category: "anadromous",
    iucn: "LC",
    maxLengthCm: 84,
    maxWeightKg: 7,
    depthM: [
      0,
      250
    ],
    tempC: [
      2,
      18
    ],
    diet: "Zooplankton, small crustaceans, insects",
    summary: "The bright-red Pacific salmon famous for mass spawning runs up the Fraser and Bristol Bay rivers, turning whole streams crimson each summer.",
    angling: {
      methods: [
        "Fly fishing",
        "Drift fishing"
      ],
      baits: [
        "Flies",
        "Roe",
        "Spinners"
      ],
      seasons: "Summer runs (Jun–Aug)",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "Bristol Bay, Alaska",
        lat: 58.5,
        lng: -158
      },
      {
        name: "Fraser River, BC",
        lat: 49.1,
        lng: -123
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "North Pacific loop then natal-river spawning",
      note: "Rears in nursery lakes, ranges across the Gulf of Alaska, then returns to spawn and die in its birth river.",
      route: [
        {
          name: "Fraser River nursery",
          lat: 49.1,
          lng: -123,
          month: "Fry"
        },
        {
          name: "Gulf of Alaska feeding",
          lat: 54,
          lng: -145,
          month: "1–3 yrs"
        },
        {
          name: "Aleutian range",
          lat: 52,
          lng: -175
        },
        {
          name: "Return to Fraser",
          lat: 49.1,
          lng: -123,
          month: "Summer run"
        }
      ]
    }
  },
  {
    id: "european-eel",
    common: "European Eel",
    scientific: "Anguilla anguilla",
    family: "Anguillidae — freshwater eels",
    water: "catadromous",
    category: "catadromous",
    iucn: "CR",
    maxLengthCm: 133,
    maxWeightKg: 6.6,
    depthM: [
      0,
      700
    ],
    tempC: [
      4,
      25
    ],
    diet: "Insects, worms, crustaceans, small fish",
    summary: "A mysterious snake-like fish that lives for decades in European rivers, then swims thousands of km to the Sargasso Sea to spawn — a route only recently confirmed by tracking.",
    angling: {
      methods: [
        "Bottom fishing",
        "Ledgering"
      ],
      baits: [
        "Worms",
        "Dead bait",
        "Liver"
      ],
      seasons: "Warm summer nights",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "River Severn, UK",
        lat: 51.4,
        lng: -3.2
      },
      {
        name: "Dutch IJsselmeer",
        lat: 52.7,
        lng: 5.4
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Rivers of Europe to the Sargasso Sea",
      note: "One of the longest spawning migrations of any fish — adults cross the Atlantic to breed in the Sargasso; larvae drift back on the Gulf Stream.",
      route: [
        {
          name: "European river (Severn)",
          lat: 51.4,
          lng: -3.2,
          month: "Silver eel: autumn"
        },
        {
          name: "Bay of Biscay",
          lat: 45,
          lng: -8
        },
        {
          name: "Azores crossing",
          lat: 38,
          lng: -28
        },
        {
          name: "Mid-Atlantic",
          lat: 32,
          lng: -50
        },
        {
          name: "Sargasso Sea (spawning)",
          lat: 26,
          lng: -66,
          month: "Spring"
        }
      ]
    }
  },
  {
    id: "striped-bass",
    common: "Striped Bass",
    scientific: "Morone saxatilis",
    family: "Moronidae — temperate basses",
    water: "anadromous",
    category: "anadromous",
    iucn: "LC",
    maxLengthCm: 200,
    maxWeightKg: 57,
    depthM: [
      0,
      60
    ],
    tempC: [
      4,
      25
    ],
    diet: "Baitfish (menhaden, herring), crabs, squid",
    summary: "The US East Coast's favorite gamefish. 'Stripers' run up rivers like the Hudson and Chesapeake to spawn, then migrate along the coast chasing bait each season.",
    angling: {
      methods: [
        "Surfcasting",
        "Trolling",
        "Live-lining"
      ],
      baits: [
        "Menhaden",
        "Eels",
        "Plugs"
      ],
      seasons: "Spring & autumn coastal runs",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "Chesapeake Bay",
        lat: 38,
        lng: -76.2
      },
      {
        name: "Cape Cod",
        lat: 41.7,
        lng: -70
      },
      {
        name: "Hudson River",
        lat: 41.07,
        lng: -73.88,
        river: true
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Coastal spring/autumn migration",
      note: "Winters near the Chesapeake, migrates north to New England for summer, and returns south in autumn.",
      route: [
        {
          name: "Chesapeake Bay (spawn/winter)",
          lat: 38,
          lng: -76.2,
          month: "Spring spawn"
        },
        {
          name: "New Jersey coast",
          lat: 39.5,
          lng: -74
        },
        {
          name: "Montauk, NY",
          lat: 41.05,
          lng: -71.85
        },
        {
          name: "Cape Cod (summer)",
          lat: 41.7,
          lng: -70,
          month: "Summer"
        },
        {
          name: "Gulf of Maine",
          lat: 43.5,
          lng: -69.5
        }
      ]
    }
  },
  {
    id: "rainbow-trout",
    common: "Rainbow Trout / Steelhead",
    scientific: "Oncorhynchus mykiss",
    family: "Salmonidae — salmon & trout",
    water: "freshwater",
    category: "anadromous",
    iucn: "LC",
    maxLengthCm: 120,
    maxWeightKg: 25.4,
    depthM: [
      0,
      200
    ],
    tempC: [
      0,
      24
    ],
    diet: "Insects, crustaceans, small fish, eggs",
    summary: "A cold-water favorite that lives two lives: river-resident 'rainbows', and sea-going 'steelhead' that migrate to the Pacific and return to spawn like salmon.",
    angling: {
      methods: [
        "Fly fishing",
        "Spinning",
        "Drift fishing"
      ],
      baits: [
        "Flies",
        "Spinners",
        "Roe"
      ],
      seasons: "Spring & autumn (steelhead runs)",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "Pacific Northwest rivers",
        lat: 47.2,
        lng: -122.7
      },
      {
        name: "Great Lakes tributaries",
        lat: 44.1,
        lng: -83
      }
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Sea-run steelhead ocean loop",
      note: "The steelhead form migrates to the North Pacific to feed, then returns to its natal river; river-resident rainbows do not migrate.",
      route: [
        {
          name: "Natal river (PNW)",
          lat: 47.2,
          lng: -122.7,
          month: "Smolt: spring"
        },
        {
          name: "North Pacific feeding",
          lat: 50,
          lng: -140,
          month: "1–3 yrs"
        },
        {
          name: "Return to river",
          lat: 47.2,
          lng: -122.7,
          month: "Winter/summer run"
        }
      ]
    }
  },
  {
    id: "chinook-salmon",
    common: "Chinook Salmon (King)",
    scientific: "Oncorhynchus tshawytscha",
    family: "Salmonidae — salmon & trout",
    water: "anadromous",
    category: "anadromous",
    iucn: "LC",
    maxLengthCm: 150,
    maxWeightKg: 61,
    depthM: [
      0,
      375
    ],
    tempC: [
      4,
      19
    ],
    diet: "Insects & fry in rivers; herring, sand eels, squid at sea",
    summary: "The largest Pacific salmon, prized by anglers as the 'king'. Hatched in rivers, it ranges far across the North Pacific, then returns to its birth stream to spawn once and die.",
    angling: {
      methods: [
        "Trolling",
        "Drift fishing",
        "Fly fishing"
      ],
      baits: [
        "Herring",
        "Spoons",
        "Roe",
        "Flies"
      ],
      seasons: "Spring & autumn river runs",
      difficulty: "Advanced"
    },
    hotspots: [
      {
        name: "Columbia River",
        lat: 46.2,
        lng: -123.9
      },
      {
        name: "Kenai River, Alaska",
        lat: 60.5,
        lng: -151.4
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Natal river → North Pacific → home to spawn",
      note: "Rears in rivers, feeds for 1–7 years across the Gulf of Alaska, then homes to its birth river to spawn and die.",
      route: [
        {
          name: "Columbia River (natal)",
          lat: 46.2,
          lng: -123.9,
          month: "Smolt: spring"
        },
        {
          name: "Gulf of Alaska (feeding)",
          lat: 55,
          lng: -145,
          month: "1–7 yrs"
        },
        {
          name: "Return to Columbia",
          lat: 46.2,
          lng: -123.9,
          month: "Spawning run"
        }
      ]
    }
  },
  {
    id: "barramundi",
    common: "Barramundi",
    scientific: "Lates calcarifer",
    family: "Latidae — lates perches",
    water: "catadromous",
    category: "catadromous",
    iucn: "LC",
    maxLengthCm: 200,
    maxWeightKg: 60,
    depthM: [
      10,
      40
    ],
    tempC: [
      20,
      30
    ],
    diet: "Fish, prawns, crabs",
    summary: "A hard-fighting icon of northern Australian and Asian waters. Barramundi begin life as males in freshwater and change to females as they mature, moving down to estuary mouths to spawn.",
    angling: {
      methods: [
        "Casting lures",
        "Live bait",
        "Fly fishing"
      ],
      baits: [
        "Soft plastics",
        "Mullet",
        "Prawns"
      ],
      seasons: "Warm wet-season run-off",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "Gulf of Carpentaria, Australia",
        lat: -15,
        lng: 137.5
      },
      {
        name: "Top End rivers, NT",
        lat: -12,
        lng: 132.4
      }
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Freshwater → estuary spawning (catadromous)",
      note: "Adults migrate downstream to river mouths and coastal estuaries to spawn around the wet season; larvae move back up into freshwater.",
      route: [
        {
          name: "Upstream freshwater",
          lat: -14.6,
          lng: 135.5,
          month: "Growth"
        },
        {
          name: "River mouth / estuary (spawn)",
          lat: -15.2,
          lng: 136.8,
          month: "Wet season"
        },
        {
          name: "Coastal shallows",
          lat: -15.6,
          lng: 137.4
        }
      ]
    }
  },
  {
    id: "brown-trout",
    common: "Brown Trout / Sea Trout",
    scientific: "Salmo trutta",
    family: "Salmonidae — salmon & trout",
    water: "freshwater",
    category: "anadromous",
    iucn: "LC",
    maxLengthCm: 140,
    maxWeightKg: 50,
    depthM: [
      0,
      70
    ],
    tempC: [
      0,
      20
    ],
    diet: "Insects, crustaceans, small fish",
    summary: "A beloved cold-water gamefish native to Europe and introduced worldwide. It lives as a river 'brown trout' or as a sea-going 'sea trout' that migrates to the coast and returns to spawn.",
    angling: {
      methods: [
        "Fly fishing",
        "Spinning"
      ],
      baits: [
        "Dry & wet flies",
        "Spinners",
        "Worms"
      ],
      seasons: "Spring & autumn",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "River Teifi, Wales",
        lat: 52.08,
        lng: -4.66,
        river: true
      },
      {
        name: "Scandinavian coasts",
        lat: 59,
        lng: 10.5
      }
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Sea-trout coastal migration (river-resident form stays put)",
      note: "The sea-run form migrates to coastal waters to feed and returns to its natal river to spawn; resident brown trout do not migrate.",
      route: [
        {
          name: "Natal river (Teifi)",
          lat: 52.08,
          lng: -4.66,
          river: true,
          month: "Smolt: spring"
        },
        {
          name: "Cardigan Bay feeding",
          lat: 52.35,
          lng: -4.4,
          month: "Summer"
        },
        {
          name: "Return to the Teifi",
          lat: 52.08,
          lng: -4.66,
          river: true,
          month: "Autumn"
        }
      ]
    }
  }
]);
