-- ==============================================================================
-- BUILDNEST — Supabase Seed Data (Demo Showcase)
-- ==============================================================================
-- NOTE: Profiles reference auth.users(id). When running against a fresh Supabase
-- project, create the demo auth users via Supabase Dashboard or Auth Admin API
-- first, OR run the local development server (`npm run dev`) which seeds
-- everything automatically into SQLite.
--
-- Public world chat rooms and communities can be seeded once an admin/founder
-- profile exists. Below are the canonical world chat rooms & community definitions.
-- ==============================================================================

INSERT INTO public.conversations (id, type, name, slug, description)
VALUES
  ('00000000-0000-4000-8000-000000000001', 'world_room', 'BUILDNEST WORLD', 'buildnest-world', 'Global builder lounge — share launches, ask questions, meet co-founders worldwide.'),
  ('00000000-0000-4000-8000-000000000002', 'world_room', 'Mumbai Builders', 'mumbai-builders', 'Founders, engineers, and designers building across Mumbai & Navi Mumbai.'),
  ('00000000-0000-4000-8000-000000000003', 'world_room', 'Pune Developers', 'pune-developers', 'SaaS, devtools, embedded systems, and student innovators in Pune.'),
  ('00000000-0000-4000-8000-000000000004', 'world_room', 'Robotics Community', 'robotics-community', 'ROS2, autonomous drones, PCBs, edge robotics, and hardware demos.'),
  ('00000000-0000-4000-8000-000000000005', 'world_room', 'AI Builders', 'ai-builders', 'LLMs, agents, computer vision, RAG pipelines, and applied ML.'),
  ('00000000-0000-4000-8000-000000000006', 'world_room', 'Startup Founders', 'startup-founders', 'Product strategy, early traction, co-founder matching, and pitch feedback.')
ON CONFLICT (slug) DO NOTHING;
