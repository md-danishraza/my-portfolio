// src/components/Projects/data/fullstackProjects.js
export const fullstackProjects = [
  {
    slug: "atlascub",
    index: "01",
    title: "Atlascub",
    subtitle: "Fashion E-Commerce Platform",
    tagline: "End-to-end commerce with CMS, payments, shipping & AI search.",
    year: "2024",
    timeline: "3 Months · Production",
    role: "Full Stack Developer",
    stack: [
      "Next.js",
      "Node.js",
      "PostgreSQL",
      "Razorpay",
      "Shiprocket",
      "AWS EC2",
      "Docker",
      "Nginx",
    ],
    image: "/projects/atlascub/cover.webp",
    accent: "#A80874",
    overview:
      "Atlascub is a production fashion commerce platform engineered end-to-end—from a custom CMS admin dashboard and real-time inventory lifecycle to hybrid semantic search and automated deployment on AWS EC2.",
    metrics: [
      { label: "Lighthouse SEO", value: "100 / 100" },
      { label: "Search Engine", value: "HNSW + FTS" },
      { label: "Infrastructure", value: "EC2 · Docker" },
    ],
    highlights: [
      "CMS-based admin dashboard for products, categories, orders & customers",
      "Razorpay payments + Shiprocket shipping + automated inventory lifecycle",
      "HNSW vector search with FTS fallback and a RAG chatbot",
      "Deployed on AWS EC2 with Docker, Nginx & GitHub Actions — 100 Lighthouse SEO",
    ],
    architecture: [
      {
        title: "Commerce & Custom CMS",
        detail:
          "Built multi-variant product catalog management, dynamic category filters, order state machines, and role-protected admin workflows.",
      },
      {
        title: "Payments & Fulfillment",
        detail:
          "Integrated Razorpay signature verification webhooks alongside Shiprocket courier scheduling and automatic stock reservation/release.",
      },
      {
        title: "Hybrid AI Search & RAG",
        detail:
          "Combined HNSW vector similarity search with PostgreSQL full-text search fallback and a context-aware RAG shopping assistant.",
      },
      {
        title: "Production DevOps",
        detail:
          "Containerized services with Docker behind Nginx reverse proxy on AWS EC2 with automated GitHub Actions CI/CD pipelines.",
      },
    ],
    gallery: [
      {
        src: "/projects/atlascub/cover.webp",
        title: "Storefront Hero & Editorial Catalog",
        caption: "Responsive storefront built for fast LCP and 100 Lighthouse SEO.",
      },
      {
        src: "/projects/atlascub/gallery-1.webp",
        title: "CMS Dashboard & Order Lifecycle",
        caption: "Admin panel for inventory variants, order tracking, and customer management.",
      },
      {
        src: "/projects/atlascub/gallery-2.webp",
        title: "Razorpay & Shiprocket Checkout",
        caption: "Verified checkout flow with live shipping rates and automated AWBs.",
      },
      {
        src: "/projects/atlascub/gallery-3.webp",
        title: "Hybrid Vector Search & RAG Assistant",
        caption: "Semantic product discovery backed by HNSW + full-text fallback.",
      },
    ],
    links: {
      live: "https://atlascub.in/",
      code: "https://github.com/md-danishraza/atlascub-client",
    },
  },
  {
    slug: "prolearn",
    index: "02",
    title: "ProLearn",
    subtitle: "LMS & Mentorship Platform",
    tagline: "Role-based learning with live video mentorship & real-time chat.",
    year: "2024",
    timeline: "2 Months · Production",
    role: "Full Stack Developer",
    stack: [
      "React",
      "Redux Toolkit",
      "RTK Query",
      "Node.js",
      "MongoDB",
      "Agora SDK",
      "WebSockets",
      "Cashfree",
    ],
    image: "/projects/prolearn/cover.webp",
    accent: "#00a896",
    overview:
      "ProLearn unifies structured course delivery with live 1-on-1 mentorship. Students browse curated curricula, enroll via multi-step Cashfree checkout, and join low-latency Agora video sessions paired with real-time WebSocket messaging.",
    metrics: [
      { label: "Live Video", value: "Agora RTC" },
      { label: "State & Cache", value: "RTK Query" },
      { label: "Messaging", value: "WebSockets" },
    ],
    highlights: [
      "Role-based course management with secure authentication",
      "RTK Query state caching for performant data flow",
      "Multi-step Cashfree checkout flow",
      "Agora SDK + WebSockets for 1-on-1 video mentorship & real-time messaging",
    ],
    architecture: [
      {
        title: "Role-Based Access & Curriculum",
        detail:
          "Separate student, mentor, and admin dashboards with JWT/session guards, module progress tracking, and video lesson streaming.",
      },
      {
        title: "RTK Query Data Layer",
        detail:
          "Normalized API caching and optimistic cache invalidation to eliminate redundant network fetches across course and session views.",
      },
      {
        title: "1-on-1 Mentorship Rooms",
        detail:
          "Agora SDK audio/video channels synchronized with WebSocket signaling for live session booking, chat, and presence updates.",
      },
      {
        title: "Multi-Step Checkout",
        detail:
          "Cashfree payment integration with server-side order verification and instant course/mentorship entitlement unlocking.",
      },
      
    ],
    gallery: [
      {
        src: "/projects/prolearn/cover.webp",
        title: "Learning Portal & Course Discovery",
        caption: "Curated curriculum cards with instant RTK Query filtering.",
      },
      {
        src: "/projects/prolearn/gallery-1.webp",
        title: "Live 1-on-1 Agora Mentorship Room",
        caption: "Low-latency WebRTC mentoring paired with real-time chat.",
      },
      {
        src: "/projects/prolearn/gallery-2.webp",
        title: "Student Progress & Mentor Dashboard",
        caption: "Role-based analytics, session scheduling, and course builder.",
      },
      {
        src: "/projects/prolearn/gallery-3.webp",
        title: "Cashfree Multi-Step Enrollment",
        caption: "Verified payment pipeline with automated seat confirmation.",
      },
      {
        src: "/projects/prolearn/gallery-7.webp",
        title: "",
        caption: "",
      },
      {
        src: "/projects/prolearn/gallery-8.webp",
        title: "",
        caption: "",
      },
      {
        src: "/projects/prolearn/gallery-6.webp",
        title: "",
        caption: "",
      },
    ],
    links: {
      live: "https://prolearn-lms.vercel.app/",
      code: "https://github.com/md-danishraza?tab=repositories&q=LMS",
    },
  },
  {
    slug: "urbankey",
    index: "03",
    title: "UrbanKey",
    subtitle: "AI Rental Marketplace",
    tagline: "GIS-powered rentals with semantic search and an AI assistant.",
    year: "2024",
    timeline: "2 Months · Production",
    role: "Full Stack Developer",
    stack: [
      "React",
      "Node.js",
      "PostgreSQL",
      "PostGIS",
      "MapTiler",
      "pgvector",
      "Gemini",
    ],
    image: "/projects/urbankey/cover.webp",
    accent: "#ff006e",
    overview:
      "UrbanKey pairs spatial geospatial querying with semantic AI discovery for residential rentals. Tenants explore neighborhoods on interactive MapTiler maps backed by PostGIS, query listings naturally with pgvector + Gemini, and manage billing seamlessly.",
    metrics: [
      { label: "Spatial Engine", value: "PostGIS" },
      { label: "Vector Index", value: "pgvector" },
      { label: "AI Assistant", value: "Gemini RAG" },
    ],
    highlights: [
      "GIS-powered marketplace built on PostGIS & MapTiler",
      "Landlord verification and tenant billing dashboards",
      "Semantic property search using pgvector embeddings",
      "AI chatbot powered by RAG + Gemini",
    ],
    architecture: [
      {
        title: "Geospatial Map Discovery",
        detail:
          "PostGIS bounding-box and radius queries streamed to interactive MapTiler vector maps for instant neighborhood filtering.",
      },
      {
        title: "Semantic Property Matching",
        detail:
          "pgvector embeddings index property amenities, transit proximity, and descriptions so natural-language queries surface relevant homes.",
      },
      {
        title: "Gemini RAG Concierge",
        detail:
          "Retrieval-augmented Gemini assistant answers lease, neighborhood, and availability questions grounded in live listing data.",
      },
      {
        title: "Trust & Billing Workflows",
        detail:
          "Dedicated landlord verification pipeline and tenant rent/invoice dashboards with clear status tracking.",
      },
    ],
    gallery: [
      {
        src: "/projects/urbankey/cover.webp",
        title: "Interactive GIS Rental Map",
        caption: "MapTiler + PostGIS spatial discovery with live viewport filtering.",
      },
      {
        src: "/projects/urbankey/gallery-1.webp",
        title: "Semantic Search & Gemini Concierge",
        caption: "Natural-language home search powered by pgvector and RAG.",
      },
      {
        src: "/projects/urbankey/gallery-2.webp",
        title: "Landlord Verification Workspace",
        caption: "Property onboarding, document checks, and listing controls.",
      },
      {
        src: "/projects/urbankey/gallery-3.webp",
        title: "Tenant Billing & Lease Overview",
        caption: "Transparent monthly statements and lease milestone tracking.",
      },
      {
        src: "/projects/urbankey/gallery-4.webp",
        title: "Cluster Map",
        caption: "Geospatially groups rental listings and shows count of property",
      },
    ],
    links: {
      live: "http://urban-key-one.vercel.app/",
      code: "https://github.com/md-danishraza/UrbanKey",
    },
  },
];
