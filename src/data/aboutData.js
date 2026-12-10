// SevaGap About Page Structured Content & Official References (Nandurbar District - LGD 486)

export const ABOUT_SECTIONS = {
  projectOverview: {
    title: 'Project Overview',
    subtitle: 'Data-bounded spatial and infrastructure gap analytics for Nandurbar District (LGD 486), Maharashtra.',
    summary:
      'SevaGap is an empirical public-service infrastructure analytics platform focused exclusively on Nandurbar District (Maharashtra, LGD Code 486), encompassing 6 Talukas (Akkalkuwa, Akrani, Nandurbar, Nawapur, Shahada, and Taloda) and 955 unique master villages. It integrates audited datasets across School Education (UDISE+ 2025-26), Public Healthcare Directory & GIS Coordinates, Drinking Water (Jal Jeevan Mission), Administrative Sanitation Coverage (SBM-G), and OpenStreetMap Road Networks while strictly preserving spatial granularity limits.',
    highlights: [
      { label: '6 Talukas • 955 Villages', detail: 'Akkalkuwa, Akrani, Nandurbar, Nawapur, Shahada, and Taloda under LGD Code 486' },
      { label: '5 Service Modules', detail: 'Education (2,099 schools), Healthcare (16 records / 4 mapped), Water (3,009 habs), Sanitation & OSM Roads' },
      { label: 'Strict Data Honesty', detail: 'Never fabricates village/taluka water stats or equates unmatched village codes with physical school absence' },
    ],
  },

  problemStatement: {
    title: 'Problem Statement',
    subtitle: 'Tribal regional disparities, siloed datasets, and spatial granularity mismatches in Nandurbar.',
    content: [
      'Nandurbar is a predominantly tribal and rural district in northwestern Maharashtra where mountainous terrain (Satpura ranges in Akrani and Akkalkuwa) creates sharp intra-district variation in infrastructure readiness.',
      'Key analytical challenges documented in the SevaGap audited pipeline include:',
    ],
    points: [
      {
        title: 'Intra-District School Infrastructure Disparities',
        description: 'UDISE+ 2025-26 data reveals stark gaps across talukas—for example, Akrani reports a 64.16% school electricity gap and 86.45% internet gap compared to 10.53% and 20.00% in Nandurbar taluka.',
      },
      {
        title: 'Mixed Spatial Granularity Across Modules',
        description: 'Education is resolved down to 955 villages (1,897 rural matched schools), Sanitation sits at block/taluka level, whereas Drinking Water and Hospital Directory datasets are strictly district-level.',
      },
      {
        title: 'Incomplete Healthcare Geolocation',
        description: 'Out of 16 district hospital directory entries, 12 lack valid coordinates (75%), and zero carry official taluka assignments—preventing complete district-wide travel-time modeling.',
      },
      {
        title: 'Administrative Reporting vs Functional Reality',
        description: 'Reported 100% administrative sanitation coverage (including 2,051 community-toilet households in Phase-I) or reported tap connections (68.66% JJM) do not independently verify daily usage or maintenance.',
      },
    ],
  },

  projectObjectives: {
    title: 'Project Objectives',
    subtitle: 'Data-bounded goals driving the SevaGap Nandurbar platform.',
    objectives: [
      {
        number: '01',
        title: 'Taluka Relative Education Gap Index',
        description: 'Compute an equally weighted, Min-Max normalized 0–1 Relative Gap Index across the 6 talukas using 4 measured school and village-matching indicators.',
      },
      {
        number: '02',
        title: '955-Village LGD Matching Explorer',
        description: 'Map 1,897 rural UDISE+ school records against the 955 unique LGD villages while transparently separating 202 urban records lacking village codes and 160 unmatched villages.',
      },
      {
        number: '03',
        title: 'Audited Healthcare & Road Proximity Layer',
        description: 'Map strictly the 4 coordinate-bearing healthcare facilities against the 7,434-segment OpenStreetMap road network while listing all 16 validated records transparently.',
      },
      {
        number: '04',
        title: 'Granularity-Preserving Policy Context',
        description: 'Surface Drinking Water (JJM), Sanitation (Phase-I/II), and OSM Road Networks at their exact verified administrative levels without inventing unsupported breakdowns.',
      },
    ],
  },

  projectScope: {
    title: 'Project Scope',
    subtitle: 'Exact territorial coverage, dataset counts, and granularity boundaries.',
    scopeItems: [
      {
        category: 'Territorial Scope',
        details: 'Nandurbar District, Maharashtra (LGD Code: 486), Nashik Division — strictly 6 Talukas and 955 unique villages (using Census 2011 baseline context).',
      },
      {
        category: 'Education & Sanitation (Taluka + Village)',
        details: 'Education covers 2,099 UDISE+ schools (1,897 rural matched across 795 villages + 202 urban without villagecode) and 160 unmatched villages. Sanitation covers 6 block records (268,407 Phase-I HH + 19,954 Phase-II IHHL + 2 self-funded).',
      },
      {
        category: 'Healthcare & Road Proximity (Partial GIS)',
        details: '16 validated hospital_directory.csv records (0 taluka-assigned). Only 4 facilities have valid coordinates and preliminary straight-line distance metrics to the nearest mapped OSM segment.',
      },
      {
        category: 'Drinking Water & OSM Roads (District Context)',
        details: 'JJM drinking water covers 3,009 habitations (10 non-PWS; 2,999 across 6 buckets; 361,645 households; 248,313 connections). OSM road network spans 7,434 records (2,501.46 km master / 2,501.49 km rounded category sum; Δ 0.03 km).',
      },
    ],
  },

  methodology: {
    title: 'Methodology & Analytical Audit Pipeline',
    subtitle: 'Multi-stage data cleaning, LGD reconciliation, Min-Max normalization, and calculation verification.',
    steps: [
      {
        step: 'Step 1',
        name: 'Raw Data Ingestion & Filtering',
        detail: 'Extracted Nandurbar records from UDISE+ 2025-26, LGD village master, hospital_directory.csv, JJM FHTC district reports, SBM-G Excel workbooks, and OSM road CSV/GeoJSON.',
      },
      {
        step: 'Step 2',
        name: 'Structural & Schema Cleaning',
        detail: 'Removed duplicate school identifiers (2,099 unique), reconciled 955 unique LGD villages, preserved missing coordinates honestly (12 of 16), and retained unverified UDISE codes without guessing.',
      },
      {
        step: 'Step 3',
        name: 'OSM Geometry & Road Proximity',
        detail: 'Expanded 7,420 LineStrings and 14 MultiLineStrings into 7,450 line geometries to cross-check straight-line nearest-road distances for the 4 coordinate-bearing hospitals.',
      },
      {
        step: 'Step 4',
        name: 'Relative Education Gap Indexing',
        detail: 'Min-Max normalized 4 indicators across the 6 talukas: unmatched village %, school electricity gap %, school internet gap %, and school road gap % (mean score 0.0022 to 1.0000).',
      },
      {
        step: 'Step 5',
        name: 'Cross-File Audit & Discrepancy Logging',
        detail: 'Documented calculation reconciliations—including the 0.03 km OSM rounding difference (2,501.46 km vs 2,501.49 km) and Sushrut Nursing Home address ambiguity.',
      },
      {
        step: 'Step 6',
        name: 'Full-Stack MySQL & React Synthesis',
        detail: 'Structured into MySQL (sevagap_db) and served via Node.js/Express REST APIs to interactive Recharts dashboards and a Leaflet GIS map.',
      },
    ],
  },

  dataSources: {
    title: 'Data Sources & Official References',
    subtitle: 'Official repositories and audited source files powering the Nandurbar datasets.',
    sources: [
      {
        name: 'UDISE+ (Unified District Information System for Education Plus)',
        department: 'Department of School Education & Literacy, Ministry of Education, Govt. of India',
        url: 'https://udiseplus.gov.in/',
        description: 'Source for Nandurbar_Education_Cleaned.csv (UDISE 2025-26): 2,099 cleaned school records across Nandurbar District (1,897 rural village-matched + 202 urban records).',
        badge: 'Education (2025-26)',
        type: 'Official Portal',
      },
      {
        name: 'Jal Jeevan Mission (JJM Integrated Management Information System)',
        department: 'Department of Drinking Water and Sanitation, Ministry of Jal Shakti, Govt. of India',
        url: 'https://ejalshakti.gov.in/jjmreport/',
        description: 'Source for SevaGap_Water_FHTC_District_Cleaned.csv (Nandurbar row): 3,009 habitations (10 non-PWS), 361,645 households, and 248,313 reported connections across 6 coverage tiers.',
        badge: 'Drinking Water (District Only)',
        type: 'Official Portal',
      },
      {
        name: 'Open Government Data (OGD) Platform India',
        department: 'National Informatics Centre (NIC), Ministry of Electronics & IT, Govt. of India',
        url: 'https://data.gov.in/',
        description: 'Source repository for hospital_directory.csv (filtered for Nandurbar: 16 validated records, 4 with coordinates) and national Census 2011 baseline context.',
        badge: 'Healthcare & Baseline',
        type: 'Data Repository',
      },
      {
        name: 'Maharashtra Village Directory (MahaVillages) & LGD',
        department: 'Revenue & Forest Department, Government of Maharashtra',
        url: 'https://mahavillages.mahabhumi.gov.in/',
        description: 'Authoritative village registry reconciling Nandurbar_Village_Master.csv (LGD District 486, 6 subdistricts, 955 unique villages with English and Marathi names).',
        badge: 'LGD 486 Village Master',
        type: 'State Directory',
      },
      {
        name: 'OpenStreetMap Road Network & SBM-G District Sanitation Workbook',
        department: 'OSM Contributors (Road Geometries) & Swachh Bharat Mission (Nandurbar.xlsx)',
        url: '#',
        description: '7,434 OSM road segments (2,501.46 km master / 2,501.49 km category sum; not an official road inventory) and 6 block administrative IHHL sanitation coverage tables.',
        badge: 'Transport & Sanitation (Audited)',
        type: 'Audited Local Datasets',
        inProgress: true,
      },
    ],
  },

  technologyStack: {
    title: 'Technology Stack',
    subtitle: 'Full-stack architecture connecting audited MySQL tables, Express REST APIs, and React visualizations.',
    categories: [
      {
        name: 'Frontend & UI Framework',
        techs: [
          { name: 'React 19', role: 'Component-driven UI with route-level code splitting' },
          { name: 'Vite 8', role: 'Fast ES-module bundler and development server' },
          { name: 'Tailwind CSS v4', role: 'Responsive utility-first styling across mobile and desktop' },
          { name: 'React Router v7', role: 'Client-side routing supporting deep-linked taluka inspection' },
          { name: 'Lucide React', role: 'Clean accessible SVG icons across all dashboards' },
        ],
      },
      {
        name: 'Visualisation & GIS Mapping',
        techs: [
          { name: 'Recharts v3', role: 'Interactive bar and donut charts for taluka and water tier comparisons' },
          { name: 'Leaflet / React-Leaflet', role: 'OpenStreetMap rendering for the 4 coordinate-bearing healthcare facilities' },
        ],
      },
      {
        name: 'Backend & Relational Database',
        techs: [
          { name: 'Node.js & Express v4', role: 'MVC REST API serving districts, talukas, 955 villages, water, health, sanitation & roads' },
          { name: 'MySQL 8 (sevagap_db)', role: 'Normalized schema with foreign keys linking talukas, 955 villages, hospitals & water buckets' },
          { name: 'Axios', role: 'HTTP client syncing live Express APIs with seamless offline audited mirror' },
        ],
      },
      {
        name: 'Data Curation & Audit Pipeline',
        techs: [
          { name: 'Python, Pandas & GeoPandas', role: 'Multi-source CSV/Excel cleaning, LGD village matching, Min-Max indexing & OSM geometry audit' },
          { name: 'Supertest Suite', role: 'Automated API endpoint and exact dataset record-count verification' },
        ],
      },
    ],
  },

  limitationsAndFutureScope: {
    title: 'Limitations & Future Scope',
    subtitle: 'All documented methodological caveats preserved transparently from the project audit.',
    limitations: [
      'Unmatched School Records (160 of 955 villages): 0 matched school records in this dataset reflects village-code matching (202 urban schools also lack villagecode) and does not prove absence of a physical school.',
      'Partial Healthcare GIS (4 of 16 records): 12 hospital directory entries lack coordinates (75%), 0 are officially assigned to talukas, and proximity metrics are straight-line OSM distances rather than travel time.',
      'District-Only Drinking Water: JJM FHTC coverage (3,009 habitations, ~68.66% reported connections) is district-level only—no taluka or village disaggregation exists, and continuity/potability are unverified.',
      'OSM Road Discrepancy & Granularity: Category sums yield 2,501.49 km while master/proximity reports cite 2,501.46 km (Δ 0.03 km across 7,434 unverified OSM lines); not split by taluka due to missing boundary polygons.',
      'Administrative Sanitation & Census Vintage: Reported 100% sanitation includes Phase-I community toilets and does not verify daily usage; Census 2011 remains the only official demographic baseline.',
    ],
    futureScope: [
      'Acquire official Maharashtra taluka polygon boundaries and village centroid coordinates so OSM road networks and healthcare buffers can be intersected accurately per taluka.',
      'Conduct GPS field verification for the 12 unmapped hospital directory facilities and expand registry coverage to include government PHCs, Sub-Centres, and CHCs.',
      'Ingest village-level Jal Jeevan Mission habitation records and water-quality lab results when officially published for Nandurbar.',
      'Re-run demographic denominators once official post-2011 Census or verified district population series are released.',
    ],
  },
};
