// ==============================================================
// data/fish.js — Curated starter species set
//
// ~16 well-known sport/food fish with real-world facts, catch
// hotspots (pins), and migration routes (glowing arcs on the globe).
//
// migration.confidence:
//   "known"     — a well-documented route (salmon runs, eel to the
//                 Sargasso, bluefin trans-Atlantic, cod to Lofoten…)
//   "estimated" — a seasonal tendency drawn to illustrate movement,
//                 not a tracked path. The UI labels these clearly.
//   "resident"  — non-migratory; stays in its range (no arc drawn).
//
// This is the offline core. Live GBIF/OBIS/Wikipedia lookups
// (data/sources.js) extend it for any other species on demand.
//
// Coordinates are [lat, lng] in degrees. Facts are approximate and
// meant as a starting atlas — the agent and live data refine them.
// ==============================================================

window.HR = window.HR || {};

HR.FISH = [
  {
    id: "atlantic-bluefin-tuna",
    common: "Atlantic Bluefin Tuna",
    scientific: "Thunnus thynnus",
    family: "Scombridae — tunas & mackerels",
    water: "saltwater",
    category: "pelagic",
    iucn: "LC", // rebounding; historically Endangered
    maxLengthCm: 300,
    maxWeightKg: 250,
    depthM: [0, 985],
    tempC: [3, 30],
    diet: "Herring, mackerel, sardines, squid, crustaceans",
    summary:
      "A giant, warm-blooded ocean sprinter that can top 250 kg and cross the Atlantic. Prized by anglers and sushi markets alike, it spawns in warm seas and feeds in cold northern waters.",
    angling: {
      methods: ["Trolling", "Chunking", "Live bait"],
      baits: ["Mackerel", "Herring", "Squid"],
      seasons: "Summer–autumn in the North Atlantic",
      difficulty: "Expert",
    },
    hotspots: [
      { name: "Gulf of Maine", lat: 43.0, lng: -68.5 },
      { name: "Strait of Gibraltar", lat: 35.95, lng: -5.6 },
      { name: "Nova Scotia shelf", lat: 44.5, lng: -60.0 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Trans-Atlantic spawning migration",
      note: "Spawns in the Gulf of Mexico and Mediterranean, then feeds in cold, rich northern waters — crossing the whole Atlantic in a year.",
      route: [
        { name: "Gulf of Mexico (spawning)", lat: 25.0, lng: -90.0, month: "Apr–Jun" },
        { name: "US East Coast", lat: 35.0, lng: -74.0 },
        { name: "Gulf of Maine (feeding)", lat: 43.0, lng: -68.5, month: "Jul–Oct" },
        { name: "Mid-Atlantic crossing", lat: 45.0, lng: -40.0 },
        { name: "Bay of Biscay", lat: 45.5, lng: -5.0 },
        { name: "Strait of Gibraltar", lat: 35.95, lng: -5.6 },
        { name: "Mediterranean (spawning)", lat: 38.5, lng: 6.0, month: "May–Jul" },
      ],
    },
  },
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
    depthM: [0, 210],
    tempC: [1, 20],
    diet: "Insects & fry in rivers; herring, capelin, sand eels at sea",
    summary:
      "Born in cold rivers, it migrates to the open North Atlantic to grow, then finds its way back to its exact birth river to spawn — one of nature's great homing journeys.",
    angling: {
      methods: ["Fly fishing", "Spinning"],
      baits: ["Flies", "Spoons", "Shrimp"],
      seasons: "Spring & autumn river runs",
      difficulty: "Advanced",
    },
    hotspots: [
      { name: "Norwegian rivers", lat: 62.5, lng: 7.0 },
      { name: "Scottish Highlands", lat: 57.5, lng: -4.5 },
      { name: "Newfoundland", lat: 48.5, lng: -56.0 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "River-to-sea and home again (anadromous)",
      note: "Feeds off Greenland and the Norwegian Sea, then returns to its natal river to spawn.",
      route: [
        { name: "Natal river (Scotland)", lat: 57.5, lng: -4.5, month: "Smolt: spring" },
        { name: "Norwegian Sea feeding", lat: 68.0, lng: 2.0 },
        { name: "West Greenland feeding", lat: 64.0, lng: -52.0, month: "1–3 yrs at sea" },
        { name: "Return crossing", lat: 60.0, lng: -25.0 },
        { name: "Spawning river (return)", lat: 57.5, lng: -4.5, month: "Autumn" },
      ],
    },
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
    depthM: [0, 250],
    tempC: [2, 18],
    diet: "Zooplankton, small crustaceans, insects",
    summary:
      "The bright-red Pacific salmon famous for mass spawning runs up the Fraser and Bristol Bay rivers, turning whole streams crimson each summer.",
    angling: {
      methods: ["Fly fishing", "Drift fishing"],
      baits: ["Flies", "Roe", "Spinners"],
      seasons: "Summer runs (Jun–Aug)",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Bristol Bay, Alaska", lat: 58.5, lng: -158.0 },
      { name: "Fraser River, BC", lat: 49.2, lng: -122.9 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "North Pacific loop then natal-river spawning",
      note: "Rears in nursery lakes, ranges across the Gulf of Alaska, then returns to spawn and die in its birth river.",
      route: [
        { name: "Fraser River nursery", lat: 49.2, lng: -122.9, month: "Fry" },
        { name: "Gulf of Alaska feeding", lat: 54.0, lng: -145.0, month: "1–3 yrs" },
        { name: "Aleutian range", lat: 52.0, lng: -175.0 },
        { name: "Return to Fraser", lat: 49.2, lng: -122.9, month: "Summer run" },
      ],
    },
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
    depthM: [0, 700],
    tempC: [4, 25],
    diet: "Insects, worms, crustaceans, small fish",
    summary:
      "A mysterious snake-like fish that lives for decades in European rivers, then swims thousands of km to the Sargasso Sea to spawn — a route only recently confirmed by tracking.",
    angling: {
      methods: ["Bottom fishing", "Ledgering"],
      baits: ["Worms", "Dead bait", "Liver"],
      seasons: "Warm summer nights",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "River Severn, UK", lat: 51.8, lng: -2.4 },
      { name: "Dutch IJsselmeer", lat: 52.7, lng: 5.4 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Rivers of Europe to the Sargasso Sea",
      note: "One of the longest spawning migrations of any fish — adults cross the Atlantic to breed in the Sargasso; larvae drift back on the Gulf Stream.",
      route: [
        { name: "European river (Severn)", lat: 51.8, lng: -2.4, month: "Silver eel: autumn" },
        { name: "Bay of Biscay", lat: 45.0, lng: -8.0 },
        { name: "Azores crossing", lat: 38.0, lng: -28.0 },
        { name: "Mid-Atlantic", lat: 32.0, lng: -50.0 },
        { name: "Sargasso Sea (spawning)", lat: 26.0, lng: -66.0, month: "Spring" },
      ],
    },
  },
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
    depthM: [0, 600],
    tempC: [0, 20],
    diet: "Fish, crabs, squid, worms",
    summary:
      "The cold-water bottom fish that built North Atlantic fisheries for centuries. Cod make dependable seasonal runs to traditional spawning grounds like Norway's Lofoten Islands.",
    angling: {
      methods: ["Bottom fishing", "Jigging"],
      baits: ["Lugworm", "Squid", "Pirks"],
      seasons: "Winter spawning runs",
      difficulty: "Beginner",
    },
    hotspots: [
      { name: "Lofoten Islands", lat: 68.2, lng: 13.6 },
      { name: "Barents Sea", lat: 74.0, lng: 36.0 },
      { name: "Georges Bank", lat: 41.5, lng: -67.5 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Barents Sea feeding → Lofoten spawning",
      note: "The famous 'skrei' run: mature cod leave the Barents Sea each winter to spawn along the Norwegian coast.",
      route: [
        { name: "Barents Sea (feeding)", lat: 74.0, lng: 36.0, month: "Summer" },
        { name: "Norwegian coast", lat: 70.5, lng: 20.0 },
        { name: "Lofoten (spawning)", lat: 68.2, lng: 13.6, month: "Jan–Apr" },
      ],
    },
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
    depthM: [0, 60],
    tempC: [4, 25],
    diet: "Baitfish (menhaden, herring), crabs, squid",
    summary:
      "The US East Coast's favorite gamefish. 'Stripers' run up rivers like the Hudson and Chesapeake to spawn, then migrate along the coast chasing bait each season.",
    angling: {
      methods: ["Surfcasting", "Trolling", "Live-lining"],
      baits: ["Menhaden", "Eels", "Plugs"],
      seasons: "Spring & autumn coastal runs",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Chesapeake Bay", lat: 38.0, lng: -76.2 },
      { name: "Cape Cod", lat: 41.7, lng: -70.0 },
      { name: "Hudson River", lat: 41.7, lng: -73.9 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Coastal spring/autumn migration",
      note: "Winters near the Chesapeake, migrates north to New England for summer, and returns south in autumn.",
      route: [
        { name: "Chesapeake Bay (spawn/winter)", lat: 38.0, lng: -76.2, month: "Spring spawn" },
        { name: "New Jersey coast", lat: 39.5, lng: -74.0 },
        { name: "Montauk, NY", lat: 41.05, lng: -71.85 },
        { name: "Cape Cod (summer)", lat: 41.7, lng: -70.0, month: "Summer" },
        { name: "Gulf of Maine", lat: 43.5, lng: -69.5 },
      ],
    },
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
    depthM: [0, 85],
    tempC: [21, 30],
    diet: "Flying fish, squid, crustaceans, small pelagics",
    summary:
      "A dazzling green-gold speedster of warm seas. Fast-growing and acrobatic, mahi-mahi follow warm currents and floating debris where bait gathers.",
    angling: {
      methods: ["Trolling", "Casting to weed lines"],
      baits: ["Ballyhoo", "Squid", "Poppers"],
      seasons: "Warm months, warm currents",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Florida Straits", lat: 25.0, lng: -80.0 },
      { name: "Gulf Stream edge", lat: 30.0, lng: -78.0 },
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Follows warm currents seasonally",
      note: "Not a fixed route — mahi track warm water and bait, shifting toward higher latitudes as seas warm in summer.",
      route: [
        { name: "Caribbean (winter)", lat: 18.0, lng: -75.0, month: "Winter" },
        { name: "Florida Straits", lat: 25.0, lng: -80.0 },
        { name: "Gulf Stream", lat: 32.0, lng: -76.0 },
        { name: "Carolinas (summer)", lat: 35.0, lng: -74.5, month: "Summer" },
      ],
    },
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
    depthM: [0, 800],
    tempC: [5, 27],
    diet: "Squid, mackerel, herring, lanternfish",
    summary:
      "A deep-diving, sword-nosed predator that hunts squid in the dark depths by day and rises toward the surface at night — a daily vertical migration of hundreds of metres.",
    angling: {
      methods: ["Deep-drop", "Night drifting"],
      baits: ["Squid", "Mackerel", "Glow rigs"],
      seasons: "Year-round in warm/temperate seas",
      difficulty: "Expert",
    },
    hotspots: [
      { name: "Florida deep drop", lat: 26.0, lng: -79.5 },
      { name: "Strait of Messina", lat: 38.2, lng: 15.6 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Daily vertical migration + seasonal latitudinal shift",
      note: "Descends to 500–800 m to feed by day, rises at night; also moves toward temperate feeding grounds in warm months.",
      route: [
        { name: "Tropical spawning waters", lat: 22.0, lng: -78.0, month: "Spring" },
        { name: "Gulf Stream", lat: 30.0, lng: -76.0 },
        { name: "Grand Banks (feeding)", lat: 44.0, lng: -50.0, month: "Summer" },
      ],
    },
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
    depthM: [0, 1000],
    tempC: [4, 20],
    diet: "Zooplankton, small fish, fish larvae",
    summary:
      "A fast, striped schooling fish that overwinters in deep water then floods inshore in huge shoals each spring to feed and spawn — a staple catch from piers and boats.",
    angling: {
      methods: ["Feathers/sabikis", "Spinning"],
      baits: ["Feather lures", "Small metals"],
      seasons: "Late spring–summer inshore",
      difficulty: "Beginner",
    },
    hotspots: [
      { name: "Celtic Sea", lat: 50.0, lng: -8.0 },
      { name: "North Sea", lat: 56.5, lng: 2.0 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Deep overwintering → inshore spawning",
      note: "Overwinters near the shelf edge, then migrates inshore and northward to spawn and feed in spring and summer.",
      route: [
        { name: "Shelf-edge overwintering", lat: 48.0, lng: -10.0, month: "Winter" },
        { name: "Celtic Sea (spawning)", lat: 50.0, lng: -8.0, month: "Spring" },
        { name: "Irish Sea", lat: 53.5, lng: -5.0 },
        { name: "North Sea (feeding)", lat: 56.5, lng: 2.0, month: "Summer" },
      ],
    },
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
    depthM: [0, 250],
    tempC: [18, 31],
    diet: "Fish, squid, crustaceans",
    summary:
      "A sleek tropical tuna with bright yellow fins, roaming warm oceans worldwide in fast-moving schools — a premier light-tackle and longline target.",
    angling: {
      methods: ["Trolling", "Chunking", "Popping"],
      baits: ["Ballyhoo", "Sardines", "Poppers"],
      seasons: "Warm season, warm water",
      difficulty: "Advanced",
    },
    hotspots: [
      { name: "Gulf of Mexico", lat: 27.0, lng: -90.0 },
      { name: "Eastern Pacific", lat: 10.0, lng: -110.0 },
      { name: "Maldives", lat: 3.2, lng: 73.2 },
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Wide tropical roaming",
      note: "Highly mobile across tropical seas following bait and temperature fronts; movements vary rather than following one fixed path.",
      route: [
        { name: "Eastern Pacific", lat: 10.0, lng: -110.0 },
        { name: "Offshore fronts", lat: 15.0, lng: -125.0 },
        { name: "Equatorial waters", lat: 2.0, lng: -140.0 },
      ],
    },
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
    depthM: [10, 190],
    tempC: [15, 27],
    diet: "Fish, shrimp, crabs, squid",
    summary:
      "A prized reef fish of the Gulf of Mexico, holding tight to wrecks, reefs and rocky bottoms. Largely a homebody — it stays near structure rather than migrating.",
    angling: {
      methods: ["Bottom fishing", "Jigging"],
      baits: ["Cut bait", "Squid", "Live pinfish"],
      seasons: "Regulated open seasons (summer)",
      difficulty: "Beginner",
    },
    hotspots: [
      { name: "Gulf of Mexico reefs", lat: 28.0, lng: -90.5 },
      { name: "Florida shelf", lat: 28.5, lng: -84.5 },
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Reef-resident (site-attached)",
      note: "Adults stay close to reef and wreck structure for years — a good example of a fish that doesn't migrate.",
      route: [],
    },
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
    depthM: [0, 100],
    tempC: [22, 30],
    diet: "Fish, crabs, lobster, octopus",
    summary:
      "A Caribbean reef grouper famous for spawning aggregations — thousands gather at the same reef corners on winter full moons, a spectacle now carefully protected.",
    angling: {
      methods: ["Bottom fishing (catch & release where protected)"],
      baits: ["Live bait", "Cut bait"],
      seasons: "Protected during spawning aggregations",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Bahamas reefs", lat: 24.5, lng: -76.5 },
      { name: "Cayman Islands", lat: 19.3, lng: -81.2 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Short spawning-aggregation migrations",
      note: "Mostly reef-resident, but travels to traditional spawning-aggregation sites around the winter full moon.",
      route: [
        { name: "Home reef", lat: 24.2, lng: -76.0 },
        { name: "Aggregation site (Bahamas)", lat: 24.5, lng: -76.5, month: "Dec–Feb full moon" },
      ],
    },
  },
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
    depthM: [0, 12],
    tempC: [5, 32],
    diet: "Fish, frogs, crayfish, insects",
    summary:
      "The most popular freshwater gamefish in North America — an ambush predator of warm lakes and ponds, exploding on lures near weeds, docks and timber.",
    angling: {
      methods: ["Casting", "Flipping", "Topwater"],
      baits: ["Plastic worms", "Crankbaits", "Frogs"],
      seasons: "Spring spawn & warm months",
      difficulty: "Beginner",
    },
    hotspots: [
      { name: "Florida lakes", lat: 28.5, lng: -81.5 },
      { name: "Lake Fork, Texas", lat: 32.8, lng: -95.55 },
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake-resident (seasonal depth shifts only)",
      note: "Stays in its home water year-round, moving shallow to spawn and deeper in heat or cold rather than migrating.",
      route: [],
    },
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
    depthM: [0, 200],
    tempC: [0, 24],
    diet: "Insects, crustaceans, small fish, eggs",
    summary:
      "A cold-water favorite that lives two lives: river-resident 'rainbows', and sea-going 'steelhead' that migrate to the Pacific and return to spawn like salmon.",
    angling: {
      methods: ["Fly fishing", "Spinning", "Drift fishing"],
      baits: ["Flies", "Spinners", "Roe"],
      seasons: "Spring & autumn (steelhead runs)",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Pacific Northwest rivers", lat: 46.5, lng: -122.0 },
      { name: "Great Lakes tributaries", lat: 44.0, lng: -83.0 },
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Sea-run steelhead ocean loop",
      note: "The steelhead form migrates to the North Pacific to feed, then returns to its natal river; river-resident rainbows do not migrate.",
      route: [
        { name: "Natal river (PNW)", lat: 46.5, lng: -122.0, month: "Smolt: spring" },
        { name: "North Pacific feeding", lat: 50.0, lng: -140.0, month: "1–3 yrs" },
        { name: "Return to river", lat: 46.5, lng: -122.0, month: "Winter/summer run" },
      ],
    },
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
    depthM: [0, 60],
    tempC: [20, 34],
    diet: "Fish, crustaceans, insects",
    summary:
      "A huge African freshwater predator reaching 2 m, native to the Nile and Congo basins and introduced to Lake Victoria — a powerful, sought-after sportfish.",
    angling: {
      methods: ["Trolling", "Casting big lures"],
      baits: ["Large plugs", "Live tilapia"],
      seasons: "Year-round in warm lakes",
      difficulty: "Advanced",
    },
    hotspots: [
      { name: "Lake Victoria", lat: -1.0, lng: 33.0 },
      { name: "Lake Nasser, Egypt", lat: 22.7, lng: 32.0 },
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake/river-resident",
      note: "Ranges within its lake or river system but does not undertake long migrations.",
      route: [],
    },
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
    depthM: [0, 30],
    tempC: [0, 25],
    diet: "Fish, frogs, ducklings, small mammals",
    summary:
      "The 'water wolf' of the northern hemisphere — a long, toothy ambush predator of weedy lakes and slow rivers across Europe, Asia and North America.",
    angling: {
      methods: ["Casting", "Trolling", "Dead-baiting"],
      baits: ["Spoons", "Jerkbaits", "Dead fish"],
      seasons: "Cool water — spring & autumn best",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Scandinavian lakes", lat: 60.5, lng: 15.0 },
      { name: "Canadian Shield lakes", lat: 52.0, lng: -95.0 },
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake/river-resident",
      note: "Holds a home range near cover; only moves short distances to shallow weedy bays to spawn in early spring.",
      route: [],
    },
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
    depthM: [0, 375],
    tempC: [4, 19],
    diet: "Insects & fry in rivers; herring, sand eels, squid at sea",
    summary:
      "The largest Pacific salmon, prized by anglers as the 'king'. Hatched in rivers, it ranges far across the North Pacific, then returns to its birth stream to spawn once and die.",
    angling: {
      methods: ["Trolling", "Drift fishing", "Fly fishing"],
      baits: ["Herring", "Spoons", "Roe", "Flies"],
      seasons: "Spring & autumn river runs",
      difficulty: "Advanced",
    },
    hotspots: [
      { name: "Columbia River", lat: 46.2, lng: -123.9 },
      { name: "Kenai River, Alaska", lat: 60.5, lng: -151.1 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Natal river → North Pacific → home to spawn",
      note: "Rears in rivers, feeds for 1–7 years across the Gulf of Alaska, then homes to its birth river to spawn and die.",
      route: [
        { name: "Columbia River (natal)", lat: 46.2, lng: -123.9, month: "Smolt: spring" },
        { name: "Gulf of Alaska (feeding)", lat: 55.0, lng: -145.0, month: "1–7 yrs" },
        { name: "Return to Columbia", lat: 46.2, lng: -123.9, month: "Spawning run" },
      ],
    },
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
    depthM: [10, 40],
    tempC: [20, 30],
    diet: "Fish, prawns, crabs",
    summary:
      "A hard-fighting icon of northern Australian and Asian waters. Barramundi begin life as males in freshwater and change to females as they mature, moving down to estuary mouths to spawn.",
    angling: {
      methods: ["Casting lures", "Live bait", "Fly fishing"],
      baits: ["Soft plastics", "Mullet", "Prawns"],
      seasons: "Warm wet-season run-off",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Gulf of Carpentaria, Australia", lat: -15.0, lng: 137.5 },
      { name: "Top End rivers, NT", lat: -12.4, lng: 132.5 },
    ],
    migration: {
      migratory: true,
      confidence: "known",
      pattern: "Freshwater → estuary spawning (catadromous)",
      note: "Adults migrate downstream to river mouths and coastal estuaries to spawn around the wet season; larvae move back up into freshwater.",
      route: [
        { name: "Upstream freshwater", lat: -14.2, lng: 135.0, month: "Growth" },
        { name: "River mouth / estuary (spawn)", lat: -15.2, lng: 136.8, month: "Wet season" },
        { name: "Coastal shallows", lat: -15.6, lng: 137.4 },
      ],
    },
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
    depthM: [0, 30],
    tempC: [22, 30],
    diet: "Baitfish, crabs, shrimp",
    summary:
      "The 'silver king' — a giant, chrome-scaled gamefish famous for spectacular leaps. Tarpon can gulp air to survive low-oxygen water and follow warm coasts on seasonal runs.",
    angling: {
      methods: ["Live bait", "Fly fishing", "Sight casting"],
      baits: ["Mullet", "Crabs", "Streamer flies"],
      seasons: "Spring–summer coastal migration",
      difficulty: "Expert",
    },
    hotspots: [
      { name: "Florida Keys", lat: 24.7, lng: -81.4 },
      { name: "Boca Grande, FL", lat: 26.7, lng: -82.3 },
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Warm-season coastal migration",
      note: "Follows warming water along the Gulf and Atlantic coasts each spring and summer — a seasonal tendency rather than one fixed track.",
      route: [
        { name: "South Florida (winter)", lat: 25.2, lng: -80.9, month: "Winter" },
        { name: "Gulf coast run", lat: 27.5, lng: -83.0, month: "Spring" },
        { name: "Carolinas / Gulf (summer)", lat: 30.0, lng: -81.5, month: "Summer" },
      ],
    },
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
    depthM: [0, 20],
    tempC: [20, 29],
    diet: "Fish, squid",
    summary:
      "One of the fastest fish in the sea, capable of bursts near 60 mph. A sleek, striped pelagic predator of warm oceans, prized for blistering runs and fine eating.",
    angling: {
      methods: ["High-speed trolling", "Wire-rig lures"],
      baits: ["Ballyhoo", "Bullet lures", "Strip baits"],
      seasons: "Warm months near structure",
      difficulty: "Advanced",
    },
    hotspots: [
      { name: "Bahamas / Gulf Stream", lat: 25.5, lng: -77.5 },
      { name: "Cabo San Lucas", lat: 22.8, lng: -109.9 },
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Follows warm currents & structure",
      note: "Wide-ranging in tropical and warm-temperate seas; movements track temperature fronts and bait rather than a fixed route.",
      route: [
        { name: "Tropical Atlantic", lat: 20.0, lng: -70.0 },
        { name: "Gulf Stream edge", lat: 28.0, lng: -78.0 },
        { name: "Warm-season high", lat: 33.0, lng: -76.0, month: "Summer" },
      ],
    },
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
    depthM: [0, 100],
    tempC: [8, 24],
    diet: "Baitfish, prawns, crabs, squid",
    summary:
      "A prized silver predator of European coasts and estuaries. Seabass move inshore to feed in warm months and retreat to deeper, milder water to spawn in winter.",
    angling: {
      methods: ["Lure fishing", "Surfcasting", "Fly fishing"],
      baits: ["Sandeel lures", "Ragworm", "Surface plugs"],
      seasons: "Late spring–autumn inshore",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "English Channel", lat: 50.2, lng: -3.5 },
      { name: "Bay of Biscay", lat: 45.5, lng: -2.5 },
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Inshore summer ↔ offshore winter spawning",
      note: "Gathers offshore in winter to spawn, then migrates inshore to estuaries and surf to feed through the warmer months.",
      route: [
        { name: "Offshore spawning (winter)", lat: 48.5, lng: -6.0, month: "Winter" },
        { name: "Channel approaches", lat: 49.8, lng: -3.5 },
        { name: "Inshore feeding (summer)", lat: 50.6, lng: -2.0, month: "Summer" },
      ],
    },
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
    depthM: [1, 30],
    tempC: [0, 27],
    diet: "Yellow perch, minnows, insects",
    summary:
      "North America's favourite eating fish, named for its large, light-gathering eyes that let it hunt at dawn, dusk and in murky water. A cool-water lake and river predator.",
    angling: {
      methods: ["Jigging", "Trolling", "Live-bait rigs"],
      baits: ["Minnows", "Nightcrawlers", "Crankbaits"],
      seasons: "Spring & autumn, low light",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Lake Erie", lat: 41.7, lng: -82.5 },
      { name: "Lake of the Woods", lat: 49.3, lng: -94.8 },
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake/river-resident",
      note: "Stays within its water body, running a short way up tributaries to spawn over gravel in early spring.",
      route: [],
    },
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
    maxWeightKg: 20,
    depthM: [0, 70],
    tempC: [0, 20],
    diet: "Insects, crustaceans, small fish",
    summary:
      "A beloved cold-water gamefish native to Europe and introduced worldwide. It lives as a river 'brown trout' or as a sea-going 'sea trout' that migrates to the coast and returns to spawn.",
    angling: {
      methods: ["Fly fishing", "Spinning"],
      baits: ["Dry & wet flies", "Spinners", "Worms"],
      seasons: "Spring & autumn",
      difficulty: "Intermediate",
    },
    hotspots: [
      { name: "Scottish & Welsh rivers", lat: 52.5, lng: -3.8 },
      { name: "Scandinavian coasts", lat: 59.0, lng: 10.5 },
    ],
    migration: {
      migratory: true,
      confidence: "estimated",
      pattern: "Sea-trout coastal migration (river-resident form stays put)",
      note: "The sea-run form migrates to coastal waters to feed and returns to its natal river to spawn; resident brown trout do not migrate.",
      route: [
        { name: "Natal river", lat: 52.5, lng: -3.8, month: "Smolt: spring" },
        { name: "Coastal feeding", lat: 53.5, lng: -4.6, month: "Summer" },
        { name: "Return to river", lat: 52.5, lng: -3.8, month: "Autumn" },
      ],
    },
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
    depthM: [1, 30],
    tempC: [3, 35],
    diet: "Insects, crustaceans, plants, detritus",
    summary:
      "One of the world's most widespread and heavily-fished freshwater species. Hardy and long-lived, carp root through soft lake and river beds and grow to great weights, prized by specimen anglers.",
    angling: {
      methods: ["Ledgering", "Hair rigs", "Float fishing"],
      baits: ["Boilies", "Sweetcorn", "Bread", "Pellets"],
      seasons: "Warm months best",
      difficulty: "Beginner",
    },
    hotspots: [
      { name: "European rivers & lakes", lat: 47.5, lng: 8.5 },
      { name: "Danube basin", lat: 45.4, lng: 20.0 },
    ],
    migration: {
      migratory: false,
      confidence: "resident",
      pattern: "Lake/river-resident",
      note: "Ranges within its home water, moving into warm, weedy margins to spawn in late spring and summer.",
      route: [],
    },
  },
];

// ── Lookups ────────────────────────────────────────────────────
HR.fishById = (id) => HR.FISH.find((f) => f.id === id) || null;

HR.findFish = (query) => {
  if (!query) return null;
  const q = String(query).trim().toLowerCase();
  // exact id / common / scientific
  let hit = HR.FISH.find(
    (f) =>
      f.id === q ||
      f.common.toLowerCase() === q ||
      f.scientific.toLowerCase() === q
  );
  if (hit) return hit;
  // partial contains (common or scientific or a distinctive word)
  hit = HR.FISH.find(
    (f) =>
      f.common.toLowerCase().includes(q) ||
      f.scientific.toLowerCase().includes(q) ||
      q.includes(f.common.toLowerCase())
  );
  return hit || null;
};

// A compact directory the agent is grounded on (kept small on tokens).
HR.fishDirectory = () =>
  HR.FISH.map((f) => ({
    id: f.id,
    common: f.common,
    scientific: f.scientific,
    water: f.water,
    migratory: f.migration.migratory,
  }));
