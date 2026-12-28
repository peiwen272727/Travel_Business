export const destinations = [
  {
    id: "Panda Base",
    name: "A morning with the pandas",
    place: "CHENGDU PANDA BASE",
    image: "/images/panda.jpg",
    tag: "Family favourite",
    category: "Family",
    description:
      "Bamboo breakfasts, curious cubs and a day the children will talk about long after you get home.",
    detail:
      "Plan a morning visit and a relaxed afternoon. Paths involve walking; discuss shuttle options and your family’s pace. Use official booking channels and check current entry requirements.",
    season: "Year-round · check opening hours",
    pace: "Gentle to moderate walking",
    source: "https://www.panda.org.cn/en/service/ticket/",
  },
  {
    id: "Jiuzhaigou",
    name: "Lakes that feel like a dream",
    place: "JIUZHAIGOU VALLEY",
    image: "/images/jiuzhaigou.jpg",
    tag: "Nature escape",
    category: "Nature",
    description:
      "Clear turquoise lakes, forest trails and mountain reflections in a UNESCO-listed valley.",
    detail:
      "Allow several days for travel from Chengdu, a full sightseeing day and rest. This is a higher-altitude journey with walking and shuttle transfers; discuss suitability for older travellers and young children before choosing it.",
    season: "Spring to autumn · weather dependent",
    pace: "Higher altitude · active day",
    source: "https://whc.unesco.org/en/list/637/",
  },
  {
    id: "Qingcheng & Dujiangyan",
    name: "A slower side of Sichuan",
    place: "QINGCHENG & DUJIANGYAN",
    image: "/images/qingcheng.jpg",
    tag: "Slow travel",
    category: "Slow travel",
    description:
      "Green mountain scenery, ancient Taoist temples and the living heritage of Dujiangyan.",
    detail:
      "Make Dujiangyan town a base for a restful stay. Mountain temple routes include steps and slopes; select lower-level walks for a gentler day. A longer stay is a planning option, not an available property listing.",
    season: "Spring & autumn · quieter weekdays",
    pace: "Town strolls or optional mountain paths",
    source: "https://whc.unesco.org/en/list/1001/",
  },
  {
    id: "Chengdu",
    name: "City lights, tea & little discoveries",
    place: "CHENGDU CITY",
    image: "/images/chengdu.jpg",
    tag: "Photo-worthy",
    category: "Culture",
    description:
      "Anshun Bridge after sunset, the IFS panda, Kuanzhai Alley and an unhurried cup of tea.",
    detail:
      "Choose a few city stops rather than fitting them all into one day. Anshun Bridge, Kuanzhai Alley and People’s Park appear in a travel creator’s Chengdu TikTok guide; these are curated ideas, not a popularity ranking.",
    season: "Year-round · evenings for bridge views",
    pace: "Flexible walking · busy city locations",
    source: "https://www.tiktok.com/@worldnomac/video/7705027452107574541",
  },
];
export const journeys = [
  {
    id: "family",
    title: "Little pandas, big memories",
    label: "FAMILY DISCOVERY",
    days: 7,
    image: "/images/panda.jpg",
    profile: "family",
    audience: "Parents & children",
    summary:
      "A first Sichuan adventure with panda mornings, playful city discoveries and space for a nap.",
    stops: "Chengdu → Panda Base → Dujiangyan → Chengdu",
    schedule: [
      [
        "Days 1–2",
        "Arrive & find your rhythm",
        "Chengdu airport arrival, settle in, a gentle neighbourhood walk and a panda morning.",
      ],
      [
        "Days 3–4",
        "Culture, made for little explorers",
        "Choose city parks, Kuanzhai Alley or a Sichuan performance. Keep afternoons flexible.",
      ],
      [
        "Days 5–6",
        "A little time in the countryside",
        "Dujiangyan heritage and optional Qingcheng scenery, with a rest day instead of another long drive.",
      ],
      [
        "Day 7",
        "Home with a few more memories",
        "Return to your Chengdu departure airport.",
      ],
    ],
  },
  {
    id: "multigeneration",
    title: "Three generations, one good trip",
    label: "TOGETHER, AT YOUR PACE",
    days: 10,
    image: "/images/qingcheng.jpg",
    profile: "multigeneration",
    audience: "Multi-generation families",
    summary:
      "Comfortable bases, fewer hotel changes and gentle days for grandparents and grandchildren.",
    stops: "Chengdu → Dujiangyan → optional Leshan → Chengdu",
    schedule: [
      [
        "Days 1–3",
        "Settle into Chengdu",
        "Airport pickup, a relaxed panda visit, teahouses and family meals.",
      ],
      [
        "Days 4–6",
        "Slow down in Dujiangyan",
        "A quieter base with a choice of town walks and lower-level sightseeing. Mountain steps are optional.",
      ],
      [
        "Days 7–9",
        "One more discovery, or simply rest",
        "An optional Leshan outing; walking routes involve stairs. Boat views depend on operations and river conditions.",
      ],
      [
        "Day 10",
        "Return to Chengdu airport",
        "Leave a comfortable buffer before your flight.",
      ],
    ],
  },
  {
    id: "explorer",
    title: "A little further into the wild",
    label: "SICHUAN SCENIC JOURNEY",
    days: 8,
    image: "/images/jiuzhaigou.jpg",
    profile: "explorer",
    audience: "Nature-loving families",
    summary:
      "Chengdu’s warm welcome and Jiuzhaigou’s extraordinary lakes, with travel days kept realistic.",
    stops: "Chengdu → Jiuzhaigou → Chengdu",
    schedule: [
      [
        "Days 1–2",
        "An easy Chengdu beginning",
        "Arrive, explore the city and visit pandas at a comfortable pace.",
      ],
      [
        "Day 3",
        "Journey to Jiuzhaigou",
        "Choose rail plus road transfers or road travel after timetable and routing confirmation.",
      ],
      [
        "Days 4–5",
        "Lakes, forests & breathing space",
        "One full valley visit, then a flexible rest day. Higher altitude and walking require suitability checks.",
      ],
      [
        "Days 6–8",
        "Back to Chengdu, without the rush",
        "Return travel, a final city day and your Chengdu airport departure.",
      ],
    ],
  },
  {
    id: "longstay",
    title: "Make Sichuan your home for a while",
    label: "LONG-STAY LIVING",
    days: 28,
    image: "/images/chengdu.jpg",
    profile: "longstay",
    audience: "Retirees & slower travellers",
    summary:
      "A stable base, local routines and optional short outings for a stay of around one month.",
    stops: "Chengdu airport → Chengdu / Dujiangyan base → Chengdu airport",
    schedule: [
      [
        "Week 1",
        "Settle in, feel at home",
        "Airport arrival and a neighbourhood orientation. Discuss a kitchen, laundry, lift and nearby shops.",
      ],
      [
        "Week 2",
        "Build your own everyday rhythm",
        "Markets, tea, park walks and free days. Guide and transport only on days you choose.",
      ],
      [
        "Week 3",
        "A few small adventures",
        "Optional panda or Dujiangyan outings, with rest in between.",
      ],
      [
        "Week 4",
        "Enjoy the familiar",
        "Stay local, revisit a favourite teahouse and return to Chengdu airport. Check permitted stay duration for your passport.",
      ],
    ],
  },
];
export const faqs = [
  [
    "Is this a confirmed booking?",
    "No. You are sending a travel planning request. We will discuss the route, availability and final price with you before anything is booked or paid for.",
  ],
  [
    "What does the estimate include?",
    "Only the services you select. Current USD amounts are illustrative planning figures, not supplier prices. Flights to and from China, insurance and unselected services are excluded. Seasonal rates, child eligibility, transport routing and property availability are confirmed individually.",
  ],
  [
    "Can we travel with grandparents or young children?",
    "Yes — tell us about pace, stairs, child ages and room preferences. Gentle city and town routes can be planned. Mountain and high-altitude journeys need a separate suitability discussion.",
  ],
  [
    "Can you plan a stay of around a month?",
    "Yes, we can help scope a longer stay with a stable base and occasional outings. Accommodation is sourced after discussion; there are no confirmed property partnerships or live listings. Check entry permission and your exact allowed stay with official authorities before making plans.",
  ],
  [
    "Will someone speak English?",
    "You can request an English- or Mandarin-speaking guide for selected sightseeing days. Availability is confirmed with the final plan.",
  ],
  [
    "How do we pay?",
    "There is no online payment on this site. The team will explain any agreed payment arrangement after confirming your plan, suppliers, final quotation and cancellation terms.",
  ],
];
