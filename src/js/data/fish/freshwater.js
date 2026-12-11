// ==============================================================
// data/fish/freshwater.js
//
// Freshwater residents — lake and river species that hold a
// home range rather than migrating between waters.
//
// Each habitat file appends its species to the shared HR.FISH atlas.
// Field shapes are documented in data/fish/registry.js. To add a fish,
// drop a new object into the matching habitat file — nothing else.
// ==============================================================

window.HR = window.HR || {};

HR.FISH = (HR.FISH || []).concat([
  {
    id: "largemouth-bass",
    common: "Largemouth Bass",
    scientific: "Micropterus salmoides",
    family: "Centrarchidae — sunfishes",
    water: "freshwater",
    category: "freshwater",
    iucn: "LC",
    maxLengthCm: 97,
    maxWeightKg: 10.1,
    depthM: [
      0,
      12
    ],
    tempC: [
      5,
      32
    ],
    diet: "Fish, frogs, crayfish, insects",
    summary: "The most popular freshwater gamefish in North America — an ambush predator of warm lakes and ponds, exploding on lures near weeds, docks and timber.",
    angling: {
      methods: [
        "Casting",
        "Flipping",
        "Topwater"
      ],
      baits: [
        "Plastic worms",
        "Crankbaits",
        "Frogs"
      ],
      seasons: "Spring spawn & warm months",
      difficulty: "Beginner"
    },
    hotspots: [
      {
        name: "Lake Okeechobee, Florida",
        lat: 26.95,
        lng: -80.83
      },
      {
        name: "Lake Fork, Texas",
        lat: 32.85,
        lng: -95.58
      }
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake-resident (seasonal depth shifts only)",
      note: "Stays in its home water year-round, moving shallow to spawn and deeper in heat or cold rather than migrating.",
      route: []
    }
  },
  {
    id: "nile-perch",
    common: "Nile Perch",
    scientific: "Lates niloticus",
    family: "Latidae — lates perches",
    water: "freshwater",
    category: "freshwater",
    iucn: "LC",
    maxLengthCm: 200,
    maxWeightKg: 200,
    depthM: [
      0,
      60
    ],
    tempC: [
      20,
      34
    ],
    diet: "Fish, crustaceans, insects",
    summary: "A huge African freshwater predator reaching 2 m, native to the Nile and Congo basins and introduced to Lake Victoria — a powerful, sought-after sportfish.",
    angling: {
      methods: [
        "Trolling",
        "Casting big lures"
      ],
      baits: [
        "Large plugs",
        "Live tilapia"
      ],
      seasons: "Year-round in warm lakes",
      difficulty: "Advanced"
    },
    hotspots: [
      {
        name: "Lake Victoria",
        lat: -1,
        lng: 33
      },
      {
        name: "Lake Nasser, Egypt",
        lat: 22.6,
        lng: 31.75
      }
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake/river-resident",
      note: "Ranges within its lake or river system but does not undertake long migrations.",
      route: []
    }
  },
  {
    id: "northern-pike",
    common: "Northern Pike",
    scientific: "Esox lucius",
    family: "Esocidae — pikes",
    water: "freshwater",
    category: "freshwater",
    iucn: "LC",
    maxLengthCm: 150,
    maxWeightKg: 25,
    depthM: [
      0,
      30
    ],
    tempC: [
      0,
      25
    ],
    diet: "Fish, frogs, ducklings, small mammals",
    summary: "The 'water wolf' of the northern hemisphere — a long, toothy ambush predator of weedy lakes and slow rivers across Europe, Asia and North America.",
    angling: {
      methods: [
        "Casting",
        "Trolling",
        "Dead-baiting"
      ],
      baits: [
        "Spoons",
        "Jerkbaits",
        "Dead fish"
      ],
      seasons: "Cool water — spring & autumn best",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "Lake Siljan, Sweden",
        lat: 60.85,
        lng: 14.75
      },
      {
        name: "Reindeer Lake, Canada",
        lat: 57.3,
        lng: -102.3
      }
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake/river-resident",
      note: "Holds a home range near cover; only moves short distances to shallow weedy bays to spawn in early spring.",
      route: []
    }
  },
  {
    id: "walleye",
    common: "Walleye",
    scientific: "Sander vitreus",
    family: "Percidae — perches",
    water: "freshwater",
    category: "freshwater",
    iucn: "LC",
    maxLengthCm: 107,
    maxWeightKg: 11,
    depthM: [
      1,
      30
    ],
    tempC: [
      0,
      27
    ],
    diet: "Yellow perch, minnows, insects",
    summary: "North America's favourite eating fish, named for its large, light-gathering eyes that let it hunt at dawn, dusk and in murky water. A cool-water lake and river predator.",
    angling: {
      methods: [
        "Jigging",
        "Trolling",
        "Live-bait rigs"
      ],
      baits: [
        "Minnows",
        "Nightcrawlers",
        "Crankbaits"
      ],
      seasons: "Spring & autumn, low light",
      difficulty: "Intermediate"
    },
    hotspots: [
      {
        name: "Lake Erie",
        lat: 41.7,
        lng: -82.5
      },
      {
        name: "Lake of the Woods",
        lat: 49.3,
        lng: -94.8
      }
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake/river-resident",
      note: "Stays within its water body, running a short way up tributaries to spawn over gravel in early spring.",
      route: []
    }
  },
  {
    id: "common-carp",
    common: "Common Carp",
    scientific: "Cyprinus carpio",
    family: "Cyprinidae — carps & minnows",
    water: "freshwater",
    category: "freshwater",
    iucn: "VU",
    maxLengthCm: 120,
    maxWeightKg: 40,
    depthM: [
      1,
      30
    ],
    tempC: [
      3,
      35
    ],
    diet: "Insects, crustaceans, plants, detritus",
    summary: "One of the world's most widespread and heavily-fished freshwater species. Hardy and long-lived, carp root through soft lake and river beds and grow to great weights, prized by specimen anglers.",
    angling: {
      methods: [
        "Ledgering",
        "Hair rigs",
        "Float fishing"
      ],
      baits: [
        "Boilies",
        "Sweetcorn",
        "Bread",
        "Pellets"
      ],
      seasons: "Warm months best",
      difficulty: "Beginner"
    },
    hotspots: [
      {
        name: "Lake Balaton, Hungary",
        lat: 46.83,
        lng: 17.73
      },
      {
        name: "Danube Delta, Romania",
        lat: 45.1,
        lng: 29.3
      }
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake/river-resident",
      note: "Ranges within its home water, moving into warm, weedy margins to spawn in late spring and summer.",
      route: []
    }
  }
]);
