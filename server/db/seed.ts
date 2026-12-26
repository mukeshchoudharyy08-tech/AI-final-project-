import { db } from './database.ts';
import { hashPassword } from '../utils/crypto.ts';

export function seedDatabaseIfEmpty() {
  seedStoriesAndReelsIfEmpty();
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM profiles').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const demoPass = hashPassword('BuildNestDemo@2026');
  const adminPass = hashPassword('BuildNestAdmin@2026');

  const users = [
    {
      id: '11111111-1111-4111-8111-111111111101',
      username: 'aarav_builds',
      full_name: 'Aarav Kulkarni',
      email: 'aarav.demo@buildnest.local',
      password_hash: demoPass,
      avatar_url: '/demo/avatar-1.svg',
      banner_url: '/demo/banner-blue.svg',
      account_identity: 'startup_founder',
      headline: 'Founder @ GridPulse AI | Building micro-grid energy orchestration in Navi Mumbai',
      bio: 'Ex-embedded systems engineer building climate & energy tech. Looking for full-stack TypeScript & ML engineers to scale GridPulse across Maharashtra.',
      city: 'Navi Mumbai',
      state: 'Maharashtra',
      country: 'India',
      education: 'B.Tech Electronics, VJTI Mumbai',
      profession: 'Startup Founder',
      skills: ['TypeScript', 'Python', 'IoT', 'Edge AI', 'React', 'PostgreSQL'],
      interests: ['CleanTech', 'Distributed Systems', 'Hardware', 'Startups'],
      achievements: ['Demo Showcase: Smart India Hackathon Finalist', 'Built 14kW solar telemetry node'],
      certifications: ['AWS Solutions Architect Associate'],
      github_url: 'https://github.com/example/aarav-demo',
      linkedin_url: 'https://linkedin.com/in/example-aarav-demo',
      portfolio_url: 'https://gridpulse-demo.example.com',
      availability: 'hiring',
      role: 'user',
      is_demo: 1,
      onboarding_completed: 1,
    },
    {
      id: '11111111-1111-4111-8111-111111111102',
      username: 'meera_robotics',
      full_name: 'Meera Deshmukh',
      email: 'meera.demo@buildnest.local',
      password_hash: demoPass,
      avatar_url: '/demo/avatar-2.svg',
      banner_url: '/demo/banner-cyan.svg',
      account_identity: 'engineer',
      headline: 'Robotics & ROS2 Engineer | Autonomous Warehouse Bots & SLAM',
      bio: 'Mechanical + Firmware engineer in Kharghar. Love turning CAD concepts into real moving robots with Jetson Orin & LiDAR.',
      city: 'Kharghar',
      state: 'Maharashtra',
      country: 'India',
      education: 'M.Tech Robotics, IIT Bombay',
      profession: 'Robotics Engineer',
      skills: ['ROS2', 'C++', 'Python', 'SLAM', 'SolidWorks', 'Embedded C'],
      interests: ['Autonomous Vehicles', 'Drones', 'Computer Vision', 'Mechatronics'],
      achievements: ['Demo Showcase: Robocon National Top 5', 'Open-source ROS2 nav stack contributor'],
      certifications: ['NVIDIA Jetson AI Specialist'],
      github_url: 'https://github.com/example/meera-robotics',
      linkedin_url: 'https://linkedin.com/in/example-meera-demo',
      portfolio_url: 'https://meera-bots.example.com',
      availability: 'open_to_cofounder',
      role: 'user',
      is_demo: 1,
      onboarding_completed: 1,
    },
    {
      id: '11111111-1111-4111-8111-111111111103',
      username: 'rohan_dev',
      full_name: 'Rohan Nair',
      email: 'rohan.demo@buildnest.local',
      password_hash: demoPass,
      avatar_url: '/demo/avatar-3.svg',
      banner_url: '/demo/banner-navy.svg',
      account_identity: 'student',
      headline: 'CS Undergrad @ COEP Pune | Full-Stack & Rust Systems Builder',
      bio: 'Third-year computer science student obsessed with developer tools, real-time collaboration engines, and WebSockets.',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      education: 'B.Tech Computer Science, COEP Technological University',
      profession: 'Student Developer',
      skills: ['React', 'Node.js', 'Rust', 'WebSockets', 'Tailwind CSS', 'Docker'],
      interests: ['DevTools', 'Open Source', 'Compilers', 'Hackathons'],
      achievements: ['Demo Showcase: Built campus transit tracker with 1,200+ student users'],
      certifications: ['Linux Foundation Open Source Cert'],
      github_url: 'https://github.com/example/rohan-dev',
      linkedin_url: 'https://linkedin.com/in/example-rohan-demo',
      portfolio_url: 'https://rohannair.example.com',
      availability: 'looking_for_work',
      role: 'user',
      is_demo: 1,
      onboarding_completed: 1,
    },
    {
      id: '11111111-1111-4111-8111-111111111104',
      username: 'ananya_ux',
      full_name: 'Ananya Verma',
      email: 'ananya.demo@buildnest.local',
      password_hash: demoPass,
      avatar_url: '/demo/avatar-4.svg',
      banner_url: '/demo/banner-blue.svg',
      account_identity: 'designer',
      headline: 'Product Designer & Design Systems Lead | Crafting calm, high-contrast B2B tools',
      bio: 'Designing SaaS workflows, interactive prototypes, and motion systems for early-stage startups in Mumbai and Bangalore.',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      education: 'B.Des Industrial Design, IDC IIT Bombay',
      profession: 'UI/UX Designer',
      skills: ['Figma', 'Design Systems', 'Framer Motion', 'Prototyping', 'UX Research', 'Tailwind CSS'],
      interests: ['Spatial UI', 'Micro-interactions', 'Developer UX', 'Accessibility'],
      achievements: ['Demo Showcase: Redesigned fintech onboarding (+34% completion in case study)'],
      certifications: ['Google UX Design Professional'],
      github_url: 'https://github.com/example/ananya-ux',
      linkedin_url: 'https://linkedin.com/in/example-ananya-demo',
      portfolio_url: 'https://ananyadesign.example.com',
      availability: 'available_for_freelance',
      role: 'user',
      is_demo: 1,
      onboarding_completed: 1,
    },
    {
      id: '11111111-1111-4111-8111-111111111105',
      username: 'kabir_ai',
      full_name: 'Kabir Malhotra',
      email: 'kabir.demo@buildnest.local',
      password_hash: demoPass,
      avatar_url: '/demo/avatar-5.svg',
      banner_url: '/demo/banner-cyan.svg',
      account_identity: 'developer',
      headline: 'Applied AI Engineer | Voice Agents & Multilingual RAG for Indian Healthcare',
      bio: 'Shipping production LLM pipelines, low-latency ASR models, and evaluation harnesses in Bangalore.',
      city: 'Bangalore',
      state: 'Karnataka',
      country: 'India',
      education: 'B.E. Information Science, RVCE Bangalore',
      profession: 'AI Engineer',
      skills: ['Python', 'PyTorch', 'FastAPI', 'LangGraph', 'pgvector', 'Next.js'],
      interests: ['Multimodal AI', 'HealthTech', 'Agentic Workflows', 'EvalOps'],
      achievements: ['Demo Showcase: Published open benchmark for Indic medical triage'],
      certifications: ['DeepLearning.AI Generative AI Specialization'],
      github_url: 'https://github.com/example/kabir-ai',
      linkedin_url: 'https://linkedin.com/in/example-kabir-demo',
      portfolio_url: 'https://kabirai.example.com',
      availability: 'looking_for_collaborators',
      role: 'user',
      is_demo: 1,
      onboarding_completed: 1,
    },
    {
      id: '11111111-1111-4111-8111-111111111106',
      username: 'sana_founder',
      full_name: 'Sana Kapoor',
      email: 'sana.demo@buildnest.local',
      password_hash: demoPass,
      avatar_url: '/demo/avatar-6.svg',
      banner_url: '/demo/banner-navy.svg',
      account_identity: 'entrepreneur',
      headline: 'Co-founder @ CraftLink | Hyperlocal D2C supply-chain SaaS in Delhi NCR',
      bio: 'Helping independent makers digitize inventory, GST billing, and instant regional dispatch.',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      education: 'MBA Strategy, FMS Delhi',
      profession: 'Entrepreneur',
      skills: ['Product Strategy', 'Growth', 'SQL', 'Operations', 'Fundraising', 'Figma'],
      interests: ['B2B SaaS', 'Supply Chain', 'Creator Economy'],
      achievements: ['Demo Showcase: Onboarded 45 pilot workshops in Delhi NCR'],
      certifications: [],
      github_url: '',
      linkedin_url: 'https://linkedin.com/in/example-sana-demo',
      portfolio_url: 'https://craftlink-demo.example.com',
      availability: 'hiring',
      role: 'user',
      is_demo: 1,
      onboarding_completed: 1,
    },
    {
      id: '11111111-1111-4111-8111-111111111199',
      username: 'buildnest_admin',
      full_name: 'BuildNest Trust & Safety',
      email: 'admin@buildnest.local',
      password_hash: adminPass,
      avatar_url: '/demo/avatar-admin.svg',
      banner_url: '/demo/banner-blue.svg',
      account_identity: 'other_professional',
      headline: 'Platform Moderation & Community Operations',
      bio: 'Official BuildNest platform operations and safety team.',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      education: '',
      profession: 'Platform Administrator',
      skills: ['Trust & Safety', 'Community Moderation', 'Platform Ops'],
      interests: ['Developer Communities', 'Startup Ecosystems'],
      achievements: [],
      certifications: [],
      github_url: '',
      linkedin_url: '',
      portfolio_url: '',
      availability: 'not_available',
      role: 'admin',
      is_demo: 1,
      onboarding_completed: 1,
    },
  ];

  const insertUser = db.prepare(`
    INSERT INTO profiles (
      id, username, full_name, email, password_hash, avatar_url, banner_url,
      account_identity, headline, bio, city, state, country, education, profession,
      experience, education_history, skills, interests, achievements, certifications,
      github_url, linkedin_url, portfolio_url, availability, role, is_demo,
      is_verified_email, onboarding_completed, profile_views
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
  `);

  for (const u of users) {
    insertUser.run(
      u.id, u.username, u.full_name, u.email, u.password_hash, u.avatar_url, u.banner_url,
      u.account_identity, u.headline, u.bio, u.city, u.state, u.country, u.education, u.profession,
      JSON.stringify([{ id: 'exp-1', title: u.profession, organization: 'Independent / Demo Lab', period: '2024 – Present' }]),
      JSON.stringify(u.education ? [{ id: 'edu-1', institution: u.education, degree: u.education, year: '2025' }] : []),
      JSON.stringify(u.skills),
      JSON.stringify(u.interests),
      JSON.stringify(u.achievements),
      JSON.stringify(u.certifications),
      u.github_url, u.linkedin_url, u.portfolio_url,
      u.availability, u.role, u.is_demo, u.onboarding_completed, 128
    );
  }

  // Projects
  const projects = [
    {
      id: '22222222-2222-4222-8222-222222222201',
      owner_id: '11111111-1111-4111-8111-111111111101',
      title: 'GridPulse OS',
      tagline: 'Edge AI forecasting & automated load balancing for campus micro-grids.',
      description: 'GridPulse OS connects smart inverters, battery banks, and weather APIs to predict rooftop solar generation and reduce diesel backup costs by up to 38% across residential societies and college campuses in Navi Mumbai.',
      problem_statement: 'Commercial campuses lose 20-35% of solar efficiency due to uncoordinated battery dispatch and sudden cloud transients.',
      proposed_solution: 'Lightweight edge inference running on ESP32/Raspberry Pi gateways paired with a real-time React telemetry dashboard.',
      category: 'startup',
      stage: 'mvp',
      logo_url: '/demo/proj-gridpulse.svg',
      cover_url: '/demo/cover-gridpulse.svg',
      tech_stack: ['TypeScript', 'React', 'Python', 'MQTT', 'TimescaleDB', 'FastAPI'],
      required_skills: ['TypeScript', 'React', 'Python', 'IoT'],
      github_url: 'https://github.com/example/gridpulse-os',
      website_url: 'https://gridpulse-demo.example.com',
      city: 'Navi Mumbai',
      state: 'Maharashtra',
      country: 'India',
      work_mode: 'hybrid',
      team_size: 4,
      collaboration_type: 'Startup Founding Team & Paid Internships',
      hiring_requirements: 'Looking for a Frontend Engineer and an Embedded Systems Intern in Navi Mumbai.',
      likes_count: 42,
      saves_count: 19,
      views_count: 340,
    },
    {
      id: '22222222-2222-4222-8222-222222222202',
      owner_id: '11111111-1111-4111-8111-111111111102',
      title: 'NavBot-X2 Autonomous Rover',
      tagline: 'Modular ROS2 indoor delivery & inspection rover built for college labs.',
      description: 'An affordable, open-hardware AMR (Autonomous Mobile Robot) platform using 2D LiDAR, stereo depth cameras, and ROS2 Humble for campus labs and SME warehouses.',
      problem_statement: 'Commercial AMRs cost over ₹12L+, locking out Indian university labs and mid-sized warehouses from robotics automation.',
      proposed_solution: 'Open-source 3D-printed & aluminum extrusion chassis with Jetson Orin Nano compute and plug-and-play Nav2 stack.',
      category: 'robotics_hardware',
      stage: 'prototype',
      logo_url: '/demo/proj-navbot.svg',
      cover_url: '/demo/cover-navbot.svg',
      tech_stack: ['ROS2', 'C++', 'Python', 'Jetson Orin', 'SolidWorks', 'STM32'],
      required_skills: ['ROS2', 'C++', 'SLAM', 'PCB Design'],
      github_url: 'https://github.com/example/navbot-x2',
      website_url: '',
      city: 'Kharghar',
      state: 'Maharashtra',
      country: 'India',
      work_mode: 'onsite',
      team_size: 3,
      collaboration_type: 'Co-founder & Hardware Collaboration',
      hiring_requirements: 'Seeking an Embedded Firmware Engineer and UI Operator Dashboard Designer.',
      likes_count: 67,
      saves_count: 31,
      views_count: 512,
    },
    {
      id: '22222222-2222-4222-8222-222222222203',
      owner_id: '11111111-1111-4111-8111-111111111103',
      title: 'CampusMesh',
      tagline: 'Peer-to-peer study rooms, project matchmaking & shuttle tracker for Pune colleges.',
      description: 'Built by COEP students to help engineering students find hackathon teammates based on verified skills, share lab notes, and track campus buses in real time.',
      problem_statement: 'College students struggle to find reliable teammates outside their immediate friend circle for hackathons and capstones.',
      proposed_solution: 'Skill-indexed student directory with real-time project boards and campus shuttle telemetry.',
      category: 'college_project',
      stage: 'launched',
      logo_url: '/demo/proj-campusmesh.svg',
      cover_url: '/demo/cover-campusmesh.svg',
      tech_stack: ['React', 'TypeScript', 'Node.js', 'WebSockets', 'PostgreSQL'],
      required_skills: ['React', 'UI/UX Design', 'Node.js'],
      github_url: 'https://github.com/example/campusmesh',
      website_url: 'https://campusmesh-demo.example.com',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      work_mode: 'hybrid',
      team_size: 5,
      collaboration_type: 'Student Contributors & Designers',
      hiring_requirements: 'Open to UI/UX designer and mobile React Native contributor.',
      likes_count: 54,
      saves_count: 27,
      views_count: 420,
    },
    {
      id: '22222222-2222-4222-8222-222222222204',
      owner_id: '11111111-1111-4111-8111-111111111105',
      title: 'SwasthyaVoice AI',
      tagline: 'Multilingual clinical intake voice assistant for rural & tier-2 clinics.',
      description: 'Low-latency Hindi, Marathi, and Kannada voice agent that structures patient symptoms into FHIR-ready notes for doctors in under 45 seconds.',
      problem_statement: 'Doctors in high-volume clinics spend 40% of consultation time typing notes instead of speaking with patients.',
      proposed_solution: 'Streaming Indic ASR + fine-tuned clinical extraction model with human-in-the-loop doctor verification.',
      category: 'ai_ml',
      stage: 'development',
      logo_url: '/demo/proj-swasthya.svg',
      cover_url: '/demo/cover-swasthya.svg',
      tech_stack: ['Python', 'PyTorch', 'FastAPI', 'Whisper', 'Next.js', 'pgvector'],
      required_skills: ['Python', 'PyTorch', 'React', 'Medical NLP'],
      github_url: 'https://github.com/example/swasthya-voice',
      website_url: 'https://swasthyavoice-demo.example.com',
      city: 'Bangalore',
      state: 'Karnataka',
      country: 'India',
      work_mode: 'remote',
      team_size: 3,
      collaboration_type: 'Paid Freelance & Equity Co-building',
      hiring_requirements: 'Looking for Full-Stack Engineer and ML Eval Researcher.',
      likes_count: 89,
      saves_count: 46,
      views_count: 780,
    },
    {
      id: '22222222-2222-4222-8222-222222222205',
      owner_id: '11111111-1111-4111-8111-111111111104',
      title: 'SlateKit Design System',
      tagline: 'Open-source accessible dark-first React + Tailwind component kit for devtools.',
      description: 'Zero-runtime-bloat UI primitives engineered specifically for engineering dashboards, CLI web consoles, and startup MVPs.',
      problem_statement: 'Early technical founders spend weeks fighting generic UI templates that break keyboard navigation and dark contrast.',
      proposed_solution: 'Copy-ready TypeScript components with WCAG AA contrast tokens and Framer Motion micro-interactions.',
      category: 'open_source',
      stage: 'launched',
      logo_url: '/demo/proj-slatekit.svg',
      cover_url: '/demo/cover-slatekit.svg',
      tech_stack: ['React', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'Vitest'],
      required_skills: ['TypeScript', 'Accessibility', 'Figma'],
      github_url: 'https://github.com/example/slatekit-ui',
      website_url: 'https://slatekit-demo.example.com',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      work_mode: 'remote',
      team_size: 2,
      collaboration_type: 'Open-Source Maintainers',
      hiring_requirements: 'Looking for OSS contributors for chart & data-table primitives.',
      likes_count: 73,
      saves_count: 38,
      views_count: 615,
    },
    {
      id: '22222222-2222-4222-8222-222222222206',
      owner_id: '11111111-1111-4111-8111-111111111106',
      title: 'CraftLink Ledger',
      tagline: 'WhatsApp-first inventory, GST invoicing & hyperlocal logistics for D2C makers.',
      description: 'Empowering independent workshops and small D2C brands in Delhi NCR with instant catalog links, automated courier labels, and cashflow analytics.',
      problem_statement: 'Independent artisans and micro-brands manage orders across scattered spreadsheets and chat threads, losing 15% revenue to stockouts.',
      proposed_solution: 'Unified mobile-first commerce OS with automated invoice generation and local courier webhook sync.',
      category: 'startup',
      stage: 'scaling',
      logo_url: '/demo/proj-craftlink.svg',
      cover_url: '/demo/cover-craftlink.svg',
      tech_stack: ['React', 'Node.js', 'PostgreSQL', 'Redis', 'Tailwind CSS'],
      required_skills: ['Full-Stack', 'Growth Marketing', 'Node.js'],
      github_url: '',
      website_url: 'https://craftlink-demo.example.com',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      work_mode: 'hybrid',
      team_size: 6,
      collaboration_type: 'Paid Roles & Founding Growth Lead',
      hiring_requirements: 'Hiring a Founding Backend Engineer and Growth Lead.',
      likes_count: 39,
      saves_count: 14,
      views_count: 295,
    },
  ];

  const insertProject = db.prepare(`
    INSERT INTO projects (
      id, owner_id, title, tagline, description, problem_statement, proposed_solution,
      category, stage, logo_url, cover_url, demo_video_url, tech_stack, required_skills,
      github_url, website_url, city, state, country, work_mode, team_size,
      collaboration_type, hiring_requirements, is_published, views_count, likes_count, saves_count, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, 1)
  `);

  const insertMember = db.prepare(`
    INSERT INTO project_members (id, project_id, user_id, role, is_admin) VALUES (?, ?, ?, ?, 1)
  `);

  for (const p of projects) {
    insertProject.run(
      p.id, p.owner_id, p.title, p.tagline, p.description, p.problem_statement, p.proposed_solution,
      p.category, p.stage, p.logo_url, p.cover_url, JSON.stringify(p.tech_stack), JSON.stringify(p.required_skills),
      p.github_url, p.website_url, p.city, p.state, p.country, p.work_mode, p.team_size,
      p.collaboration_type, p.hiring_requirements, p.views_count, p.likes_count, p.saves_count
    );
    insertMember.run(`pm-${p.id.slice(-4)}`, p.id, p.owner_id, 'Founder & Owner');
  }

  // Opportunities (transparent compensation!)
  const opportunities = [
    {
      id: '33333333-3333-4333-8333-333333333301',
      project_id: '22222222-2222-4222-8222-222222222201',
      owner_id: '11111111-1111-4111-8111-111111111101',
      title: 'Frontend Engineer (React + Telemetry Charts)',
      role_category: 'frontend_engineer',
      required_skills: ['React', 'TypeScript', 'Tailwind CSS', 'WebSockets'],
      responsibilities: 'Build real-time energy consumption graphs, alert timelines, and mobile-responsive operator controls for GridPulse OS.',
      openings_count: 2,
      experience_level: '1+ year or strong portfolio',
      city: 'Navi Mumbai',
      state: 'Maharashtra',
      country: 'India',
      work_mode: 'hybrid',
      compensation_type: 'paid',
      compensation_amount: '₹25,000 – ₹45,000 / month',
      deadline: '2026-12-31',
      application_instructions: 'Share your GitHub or live project link showing interactive dashboard work.',
    },
    {
      id: '33333333-3333-4333-8333-333333333302',
      project_id: '22222222-2222-4222-8222-222222222202',
      owner_id: '11111111-1111-4111-8111-111111111102',
      title: 'Technical Co-Founder (Embedded & Firmware)',
      role_category: 'cofounder',
      required_skills: ['C++', 'ROS2', 'STM32', 'CAN Bus'],
      responsibilities: 'Own motor controller firmware, sensor fusion pipelines, and field testing for NavBot-X2 in Kharghar & Pune pilots.',
      openings_count: 1,
      experience_level: '2+ years / Robotics club lead',
      city: 'Kharghar',
      state: 'Maharashtra',
      country: 'India',
      work_mode: 'onsite',
      compensation_type: 'equity',
      compensation_amount: '15% – 25% Co-founder Equity',
      deadline: '2027-01-15',
      application_instructions: 'Include links to hardware builds, ROS2 repos, or competition bots.',
    },
    {
      id: '33333333-3333-4333-8333-333333333303',
      project_id: '22222222-2222-4222-8222-222222222204',
      owner_id: '11111111-1111-4111-8111-111111111105',
      title: 'Applied AI Engineer (ASR & Evaluation)',
      role_category: 'ai_engineer',
      required_skills: ['Python', 'PyTorch', 'FastAPI', 'LLM Evals'],
      responsibilities: 'Benchmark Hindi/Marathi medical ASR accuracy and build automated hallucination guardrails.',
      openings_count: 1,
      experience_level: 'Intermediate',
      city: 'Bangalore',
      state: 'Karnataka',
      country: 'India',
      work_mode: 'remote',
      compensation_type: 'paid',
      compensation_amount: '₹55,000 / month + 1.5% ESOP',
      deadline: '2027-01-20',
      application_instructions: 'Tell us about an NLP/speech pipeline you shipped.',
    },
    {
      id: '33333333-3333-4333-8333-333333333304',
      project_id: '22222222-2222-4222-8222-222222222203',
      owner_id: '11111111-1111-4111-8111-111111111103',
      title: 'UI/UX Designer (Student Collaborator)',
      role_category: 'ui_ux_designer',
      required_skills: ['Figma', 'Mobile UI', 'Design Systems'],
      responsibilities: 'Design the campus study room flow and mobile schedule cards for CampusMesh.',
      openings_count: 1,
      experience_level: 'Student / Beginner Friendly',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      work_mode: 'remote',
      compensation_type: 'revenue_share',
      compensation_amount: '20% Revenue Share from Campus Sponsorships',
      deadline: '2027-01-10',
      application_instructions: 'Attach your Figma portfolio or Behance link.',
    },
    {
      id: '33333333-3333-4333-8333-333333333305',
      project_id: '22222222-2222-4222-8222-222222222205',
      owner_id: '11111111-1111-4111-8111-111111111104',
      title: 'Open-Source Accessibility Maintainer',
      role_category: 'volunteer',
      required_skills: ['TypeScript', 'ARIA', 'React', 'Vitest'],
      responsibilities: 'Audit keyboard focus traps and write unit tests for SlateKit UI components.',
      openings_count: 3,
      experience_level: 'Open to All',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      work_mode: 'remote',
      compensation_type: 'volunteer',
      compensation_amount: 'Open Source Maintainer Credit + Swag',
      deadline: null,
      application_instructions: 'Link any open-source PR or accessibility work.',
    },
    {
      id: '33333333-3333-4333-8333-333333333306',
      project_id: '22222222-2222-4222-8222-222222222206',
      owner_id: '11111111-1111-4111-8111-111111111106',
      title: 'Full-Stack Freelance Engineer (Billing & Courier Webhooks)',
      role_category: 'freelancer',
      required_skills: ['Node.js', 'PostgreSQL', 'React', 'REST APIs'],
      responsibilities: 'Integrate Delhivery & Shiprocket shipping webhooks and automate GST PDF generation.',
      openings_count: 1,
      experience_level: '2+ years',
      city: 'Delhi',
      state: 'Delhi',
      country: 'India',
      work_mode: 'remote',
      compensation_type: 'negotiable',
      compensation_amount: '₹40,000 – ₹70,000 fixed milestone',
      deadline: '2027-01-05',
      application_instructions: 'Share past e-commerce or webhook integration work.',
    },
  ];

  const insertOpp = db.prepare(`
    INSERT INTO opportunities (
      id, project_id, owner_id, title, role_category, required_skills, responsibilities,
      openings_count, experience_level, city, state, country, work_mode,
      compensation_type, compensation_amount, deadline, application_instructions, status, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 1)
  `);

  for (const o of opportunities) {
    insertOpp.run(
      o.id, o.project_id, o.owner_id, o.title, o.role_category,
      JSON.stringify(o.required_skills), o.responsibilities, o.openings_count,
      o.experience_level, o.city, o.state, o.country, o.work_mode,
      o.compensation_type, o.compensation_amount, o.deadline, o.application_instructions
    );
  }

  // Communities
  const communities = [
    {
      id: '44444444-4444-4444-8444-444444444401',
      slug: 'startup-builders',
      name: 'Startup Builders India',
      description: 'Founders shipping MVPs, sharing traction metrics, and finding early co-founders across India.',
      category: 'Startups',
      city: 'Mumbai',
      state: 'Maharashtra',
      cover_url: '/demo/cover-gridpulse.svg',
      owner_id: '11111111-1111-4111-8111-111111111101',
      members_count: 4,
    },
    {
      id: '44444444-4444-4444-8444-444444444402',
      slug: 'robotics-hardware',
      name: 'Robotics & Hardware Lab',
      description: 'ROS2, custom PCBs, 3D printing, autonomous drones, and mechatronics build logs.',
      category: 'Robotics',
      city: 'Kharghar',
      state: 'Maharashtra',
      cover_url: '/demo/cover-navbot.svg',
      owner_id: '11111111-1111-4111-8111-111111111102',
      members_count: 3,
    },
    {
      id: '44444444-4444-4444-8444-444444444403',
      slug: 'ai-ml-engineers',
      name: 'AI & Machine Learning',
      description: 'Applied LLMs, Indic voice models, RAG architectures, and production AI benchmarks.',
      category: 'AI & ML',
      city: 'Bangalore',
      state: 'Karnataka',
      cover_url: '/demo/cover-swasthya.svg',
      owner_id: '11111111-1111-4111-8111-111111111105',
      members_count: 4,
    },
    {
      id: '44444444-4444-4444-8444-444444444404',
      slug: 'college-innovators',
      name: 'College Innovators & Hackathons',
      description: 'Students building capstone projects, hackathon demos, and first startups.',
      category: 'College',
      city: 'Pune',
      state: 'Maharashtra',
      cover_url: '/demo/cover-campusmesh.svg',
      owner_id: '11111111-1111-4111-8111-111111111103',
      members_count: 4,
    },
    {
      id: '44444444-4444-4444-8444-444444444405',
      slug: 'product-designers',
      name: 'Product Designers & UI Systems',
      description: 'Design critiques, component architecture, Figma workflows, and motion design.',
      category: 'Design',
      city: 'Mumbai',
      state: 'Maharashtra',
      cover_url: '/demo/cover-slatekit.svg',
      owner_id: '11111111-1111-4111-8111-111111111104',
      members_count: 3,
    },
  ];

  const insertCommunity = db.prepare(`
    INSERT INTO communities (id, slug, name, description, category, city, state, cover_url, owner_id, members_count, is_demo)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
  `);
  const insertCommunityMember = db.prepare(`
    INSERT INTO community_members (id, community_id, user_id, role) VALUES (?, ?, ?, ?)
  `);

  for (const c of communities) {
    insertCommunity.run(c.id, c.slug, c.name, c.description, c.category, c.city, c.state, c.cover_url, c.owner_id, c.members_count);
    insertCommunityMember.run(`cm-${c.id.slice(-4)}-owner`, c.id, c.owner_id, 'owner');
  }
  insertCommunityMember.run('cm-extra-1', '44444444-4444-4444-8444-444444444401', '11111111-1111-4111-8111-111111111103', 'member');
  insertCommunityMember.run('cm-extra-2', '44444444-4444-4444-8444-444444444401', '11111111-1111-4111-8111-111111111104', 'moderator');
  insertCommunityMember.run('cm-extra-3', '44444444-4444-4444-8444-444444444403', '11111111-1111-4111-8111-111111111101', 'member');

  // Posts
  const posts = [
    {
      id: '55555555-5555-4555-8555-555555555501',
      author_id: '11111111-1111-4111-8111-111111111101',
      project_id: '22222222-2222-4222-8222-222222222201',
      community_id: '44444444-4444-4444-8444-444444444401',
      post_type: 'launch',
      category: 'Startup',
      content: 'Just deployed GridPulse OS v0.8 on our pilot rooftop array in Navi Mumbai! Real-time MQTT telemetry + 24h cloud-cover forecasting cut diesel generator runtime by 34% this week. Looking for a React + TypeScript Frontend Engineer to join us!',
      github_url: 'https://github.com/example/gridpulse-os',
      external_url: '',
      hashtags: ['CleanTech', 'NaviMumbai', 'Startup', 'React', 'IoT'],
      city: 'Navi Mumbai',
      state: 'Maharashtra',
      media_type: 'image',
      media_url: '/demo/cover-gridpulse.svg',
      likes_count: 28,
      comments_count: 2,
    },
    {
      id: '55555555-5555-4555-8555-555555555502',
      author_id: '11111111-1111-4111-8111-111111111102',
      project_id: '22222222-2222-4222-8222-222222222202',
      community_id: '44444444-4444-4444-8444-444444444402',
      post_type: 'demo',
      category: 'Robotics',
      content: 'NavBot-X2 completed its first autonomous multi-room SLAM run in our Kharghar workshop! LiDAR loop closure held within 3cm drift over a 180m corridor. Searching for a firmware co-founder who loves STM32 + CAN bus.',
      github_url: 'https://github.com/example/navbot-x2',
      external_url: '',
      hashtags: ['Robotics', 'ROS2', 'Kharghar', 'SLAM', 'Hardware'],
      city: 'Kharghar',
      state: 'Maharashtra',
      media_type: 'image',
      media_url: '/demo/cover-navbot.svg',
      likes_count: 45,
      comments_count: 1,
    },
    {
      id: '55555555-5555-4555-8555-555555555503',
      author_id: '11111111-1111-4111-8111-111111111105',
      project_id: '22222222-2222-4222-8222-222222222204',
      community_id: '44444444-4444-4444-8444-444444444403',
      post_type: 'progress',
      category: 'AI & ML',
      content: 'Benchmark update on SwasthyaVoice AI: quantized streaming ASR latency dropped from 620ms to 210ms on Marathi + Hindi mixed speech. Huge milestone for tier-2 clinic consultations!',
      github_url: 'https://github.com/example/swasthya-voice',
      external_url: '',
      hashtags: ['AI', 'VoiceAgents', 'HealthTech', 'Bangalore', 'PyTorch'],
      city: 'Bangalore',
      state: 'Karnataka',
      media_type: 'image',
      media_url: '/demo/cover-swasthya.svg',
      likes_count: 61,
      comments_count: 1,
    },
    {
      id: '55555555-5555-4555-8555-555555555504',
      author_id: '11111111-1111-4111-8111-111111111104',
      project_id: '22222222-2222-4222-8222-222222222205',
      community_id: '44444444-4444-4444-8444-444444444405',
      post_type: 'resource',
      category: 'Design',
      content: 'Published our SlateKit Dark-First Design Tokens & Accessibility Checklist! If you are building a developer product or SaaS dashboard, avoid neon eye-strain — pair deep navy surfaces with crisp cyan micro-accents.',
      github_url: 'https://github.com/example/slatekit-ui',
      external_url: '',
      hashtags: ['DesignSystems', 'UIUX', 'Mumbai', 'OpenSource', 'Accessibility'],
      city: 'Mumbai',
      state: 'Maharashtra',
      media_type: 'image',
      media_url: '/demo/cover-slatekit.svg',
      likes_count: 37,
      comments_count: 0,
    },
    {
      id: '55555555-5555-4555-8555-555555555505',
      author_id: '11111111-1111-4111-8111-111111111103',
      project_id: '22222222-2222-4222-8222-222222222203',
      community_id: '44444444-4444-4444-8444-444444444404',
      post_type: 'update',
      category: 'College Project',
      content: 'CampusMesh crossed 1,200 student signups across Pune! Next sprint: adding real-time hackathon team matching + Figma UI overhaul. Any student designers in Pune want to collaborate?',
      github_url: 'https://github.com/example/campusmesh',
      external_url: '',
      hashtags: ['Pune', 'StudentBuilders', 'WebDev', 'Hackathon'],
      city: 'Pune',
      state: 'Maharashtra',
      media_type: 'image',
      media_url: '/demo/cover-campusmesh.svg',
      likes_count: 33,
      comments_count: 0,
    },
    {
      id: '55555555-5555-4555-8555-555555555506',
      author_id: '11111111-1111-4111-8111-111111111106',
      project_id: '22222222-2222-4222-8222-222222222206',
      community_id: '44444444-4444-4444-8444-444444444401',
      post_type: 'question',
      category: 'Startup',
      content: 'Founders building B2B/D2C ops tools in India: what worked best for your first 50 paying SMB customers — cold WhatsApp demos, local trade associations, or founder-led onboarding?',
      github_url: '',
      external_url: '',
      hashtags: ['Founders', 'Delhi', 'B2BSaaS', 'Growth'],
      city: 'Delhi',
      state: 'Delhi',
      media_type: '',
      media_url: '',
      likes_count: 19,
      comments_count: 1,
    },
  ];

  const insertPost = db.prepare(`
    INSERT INTO posts (
      id, author_id, project_id, community_id, post_type, category, content,
      github_url, external_url, hashtags, city, state, country,
      likes_count, comments_count, shares_count, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'India', ?, ?, 4, 1)
  `);
  const insertMedia = db.prepare(`
    INSERT INTO post_media (id, post_id, media_type, media_url, sort_order) VALUES (?, ?, ?, ?, 0)
  `);

  for (const p of posts) {
    insertPost.run(
      p.id, p.author_id, p.project_id, p.community_id, p.post_type, p.category, p.content,
      p.github_url, p.external_url, JSON.stringify(p.hashtags), p.city, p.state,
      p.likes_count, p.comments_count
    );
    if (p.media_url) {
      insertMedia.run(`pm-${p.id.slice(-4)}`, p.id, p.media_type, p.media_url);
    }
  }

  // Comments
  const insertComment = db.prepare(`
    INSERT INTO comments (id, post_id, author_id, parent_id, content) VALUES (?, ?, ?, ?, ?)
  `);
  insertComment.run('c-1', '55555555-5555-4555-8555-555555555501', '11111111-1111-4111-8111-111111111103', null, '34% diesel reduction on a live campus array is awesome! Are you using WebSockets or SSE for the MQTT bridge?');
  insertComment.run('c-2', '55555555-5555-4555-8555-555555555501', '11111111-1111-4111-8111-111111111101', 'c-1', 'WebSockets over TLS! Keeping latency under 120ms for inverter state updates.');
  insertComment.run('c-3', '55555555-5555-4555-8555-555555555502', '11111111-1111-4111-8111-111111111101', null, '3cm drift over 180m is super clean. Would love to check out your Nav2 costmap config!');
  insertComment.run('c-4', '55555555-5555-4555-8555-555555555503', '11111111-1111-4111-8111-111111111104', null, '210ms latency is magical for real conversations. Let me know if you need a cleaner tablet UI for doctors!');
  insertComment.run('c-5', '55555555-5555-4555-8555-555555555506', '11111111-1111-4111-8111-111111111101', null, 'In-person founder onboarding for the first 15 pilots taught us 10x more than any cold outreach!');

  // Follows
  const insertFollow = db.prepare('INSERT INTO follows (id, follower_id, following_id) VALUES (?, ?, ?)');
  insertFollow.run('f-1', '11111111-1111-4111-8111-111111111103', '11111111-1111-4111-8111-111111111101');
  insertFollow.run('f-2', '11111111-1111-4111-8111-111111111103', '11111111-1111-4111-8111-111111111102');
  insertFollow.run('f-3', '11111111-1111-4111-8111-111111111101', '11111111-1111-4111-8111-111111111102');
  insertFollow.run('f-4', '11111111-1111-4111-8111-111111111104', '11111111-1111-4111-8111-111111111105');

  // World Chat Rooms & Project Group Chats
  const worldRooms = [
    { id: '00000000-0000-4000-8000-000000000001', type: 'world_room', name: 'BUILDNEST WORLD', slug: 'buildnest-world', description: 'Global builder lounge — share launches, ask questions, meet co-founders worldwide.' },
    { id: '00000000-0000-4000-8000-000000000002', type: 'world_room', name: 'Mumbai Builders', slug: 'mumbai-builders', description: 'Founders, engineers, and designers building across Mumbai & Navi Mumbai.' },
    { id: '00000000-0000-4000-8000-000000000003', type: 'world_room', name: 'Pune Developers', slug: 'pune-developers', description: 'SaaS, devtools, embedded systems, and student innovators in Pune.' },
    { id: '00000000-0000-4000-8000-000000000004', type: 'world_room', name: 'Robotics Community', slug: 'robotics-community', description: 'ROS2, autonomous drones, PCBs, edge robotics, and hardware demos.' },
    { id: '00000000-0000-4000-8000-000000000005', type: 'world_room', name: 'AI Builders', slug: 'ai-builders', description: 'LLMs, agents, computer vision, RAG pipelines, and applied ML.' },
    { id: '00000000-0000-4000-8000-000000000006', type: 'world_room', name: 'Startup Founders', slug: 'startup-founders', description: 'Product strategy, early traction, co-founder matching, and pitch feedback.' },
  ];

  const insertConv = db.prepare(`
    INSERT INTO conversations (id, type, name, slug, description, project_id, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  for (const r of worldRooms) {
    insertConv.run(r.id, r.type, r.name, r.slug, r.description, null, '11111111-1111-4111-8111-111111111199');
  }

  // Project group chats for demo projects
  insertConv.run('00000000-0000-4000-8000-000000000101', 'project_group', 'GridPulse OS Team Room', null, 'Project collaboration room for GridPulse OS', '22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101');
  const insertConvMember = db.prepare('INSERT INTO conversation_members (id, conversation_id, user_id, role) VALUES (?, ?, ?, ?)');
  insertConvMember.run('cm-gp-1', '00000000-0000-4000-8000-000000000101', '11111111-1111-4111-8111-111111111101', 'owner');
  insertConvMember.run('cm-gp-2', '00000000-0000-4000-8000-000000000101', '11111111-1111-4111-8111-111111111103', 'member');

  // Seed initial World Chat messages
  const insertMsg = db.prepare(`
    INSERT INTO messages (id, conversation_id, sender_id, content, reactions) VALUES (?, ?, ?, ?, ?)
  `);
  insertMsg.run('m-w1', '00000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111101', 'Welcome to BUILDNEST WORLD! Drop what you are building this week and where you are based.', JSON.stringify({ '🚀': ['11111111-1111-4111-8111-111111111102', '11111111-1111-4111-8111-111111111103'] }));
  insertMsg.run('m-w2', '00000000-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111102', 'Testing SLAM loop closure on NavBot-X2 in Kharghar today. Always excited to jam with firmware & ROS2 folks!', JSON.stringify({ '🔥': ['11111111-1111-4111-8111-111111111101'] }));
  insertMsg.run('m-w3', '00000000-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111104', 'Any Mumbai/Navi Mumbai founders hosting a weekend build meetup?', JSON.stringify({}));
  insertMsg.run('m-w4', '00000000-0000-4000-8000-000000000005', '11111111-1111-4111-8111-111111111105', 'Just benchmarked quantized Whisper on Indic clinical audio — happy to share our eval script!', JSON.stringify({}));

  seedStoriesAndReelsIfEmpty();
}

export function seedStoriesAndReelsIfEmpty() {
  const profilesReady = (db.prepare('SELECT COUNT(*) as cnt FROM profiles').get() as { cnt: number }).cnt > 0;
  if (!profilesReady) return;

  const storyCount = (db.prepare('SELECT COUNT(*) as cnt FROM stories').get() as { cnt: number }).cnt;
  if (storyCount === 0) {
    const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const insertStory = db.prepare(`
      INSERT OR IGNORE INTO stories (id, author_id, project_id, media_type, media_url, caption, reactions, is_demo, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
    `);
    insertStory.run('st-1', '11111111-1111-4111-8111-111111111101', '22222222-2222-4222-8222-222222222201', 'image', '/demo/cover-gridpulse.svg', 'GridPulse OS telemetry hit 34% diesel reduction in Navi Mumbai!', JSON.stringify({ '🚀': ['11111111-1111-4111-8111-111111111103'] }), expires);
    insertStory.run('st-2', '11111111-1111-4111-8111-111111111102', '22222222-2222-4222-8222-222222222202', 'video', '/demo/reel-navbot.mp4', 'NavBot-X2 autonomous SLAM corridor run in Kharghar.', JSON.stringify({ '🔥': ['11111111-1111-4111-8111-111111111101'] }), expires);
    insertStory.run('st-3', '11111111-1111-4111-8111-111111111105', '22222222-2222-4222-8222-222222222204', 'image', '/demo/cover-swasthya.svg', '210ms streaming Marathi + Hindi clinical voice triage.', JSON.stringify({}), expires);
    insertStory.run('st-4', '11111111-1111-4111-8111-111111111104', '22222222-2222-4222-8222-222222222205', 'image', '/demo/cover-slatekit.svg', 'Refining Deep Navy + Teal + Gold UI tokens for BUILDNEST 2.0.', JSON.stringify({}), expires);
  }

  const reelCount = (db.prepare(`SELECT COUNT(*) as cnt FROM posts WHERE post_type = 'reel'`).get() as { cnt: number }).cnt;
  if (reelCount === 0) {
    const insertPost = db.prepare(`
      INSERT OR IGNORE INTO posts (
        id, author_id, project_id, community_id, post_type, category, content,
        github_url, external_url, hashtags, city, state, country,
        likes_count, comments_count, shares_count, reposts_count, is_demo
      ) VALUES (?, ?, ?, ?, 'reel', ?, ?, ?, '', ?, ?, ?, 'India', ?, 0, 2, 3, 1)
    `);
    const insertMedia = db.prepare(`
      INSERT OR IGNORE INTO post_media (id, post_id, media_type, media_url, sort_order) VALUES (?, ?, 'video', ?, 0)
    `);
    insertPost.run(
      '55555555-5555-4555-8555-555555555507',
      '11111111-1111-4111-8111-111111111102',
      '22222222-2222-4222-8222-222222222202',
      '44444444-4444-4444-8444-444444444402',
      'Robotics',
      'Watch NavBot-X2 LiDAR costmap & obstacle avoidance simulation running at 25Hz on Jetson Orin Nano!',
      'https://github.com/example/navbot-x2',
      JSON.stringify(['Robotics', 'ROS2', 'DemoReel', 'Kharghar']),
      'Kharghar',
      'Maharashtra',
      52
    );
    insertMedia.run('pm-5507', '55555555-5555-4555-8555-555555555507', '/demo/reel-navbot.mp4');

    insertPost.run(
      '55555555-5555-4555-8555-555555555508',
      '11111111-1111-4111-8111-111111111101',
      '22222222-2222-4222-8222-222222222201',
      '44444444-4444-4444-8444-444444444401',
      'Startup',
      'GridPulse OS live inverter load-balancing telemetry demo — balancing rooftop solar peaks in real time.',
      'https://github.com/example/gridpulse-os',
      JSON.stringify(['CleanTech', 'StartupDemo', 'NaviMumbai']),
      'Navi Mumbai',
      'Maharashtra',
      41
    );
    insertMedia.run('pm-5508', '55555555-5555-4555-8555-555555555508', '/demo/reel-gridpulse.mp4');
  }
}
