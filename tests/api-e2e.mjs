import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Use an isolated temporary SQLite database for automated verification
const tmpDb = path.join(os.tmpdir(), `buildnest-test-${Date.now()}.db`);
process.env.BUILDNEST_DB_PATH = tmpDb;
process.env.NODE_ENV = 'test';

const { server } = await import('../server/index.ts');

await new Promise((resolve) => server.listen(0, resolve));
const { port } = server.address();
const BASE = `http://localhost:${port}/api`;

async function api(pathname, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${BASE}${pathname}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

try {
  console.log('Running BUILDNEST E2E API verification...');

  // 17. Unauthorized users cannot access protected pages/endpoints
  const unauthProfileEdit = await api('/profiles/me', { method: 'PUT', body: { headline: 'Hack' } });
  assert.equal(unauthProfileEdit.status, 401);
  const unauthAdmin = await api('/admin/overview');
  assert.equal(unauthAdmin.status, 401);

  // 1. A new user can register
  const signup1 = await api('/auth/signup', {
    method: 'POST',
    body: {
      full_name: 'Kiran Patel',
      username: 'kiran_builder',
      email: 'kiran@example.com',
      password: 'StrongPassword@123',
      city: 'Navi Mumbai',
      state: 'Maharashtra',
      country: 'India',
      profession: 'Full-Stack Developer',
      skills: ['React', 'TypeScript', 'Node.js'],
      interests: ['Startups', 'AI'],
      account_identity: 'developer',
    },
  });
  assert.equal(signup1.status, 201);
  assert.ok(signup1.data.token);
  const kiranToken = signup1.data.token;
  const kiranId = signup1.data.user.id;

  // Register second user (applicant)
  const signup2 = await api('/auth/signup', {
    method: 'POST',
    body: {
      full_name: 'Diya Rao',
      username: 'diya_designer',
      email: 'diya@example.com',
      password: 'StrongPassword@123',
      city: 'Pune',
      state: 'Maharashtra',
      account_identity: 'designer',
      skills: ['Figma', 'UI/UX'],
    },
  });
  assert.equal(signup2.status, 201);
  const diyaToken = signup2.data.token;
  const diyaId = signup2.data.user.id;

  // Normal user cannot access admin dashboard
  const normalAdminAttempt = await api('/admin/overview', { token: kiranToken });
  assert.equal(normalAdminAttempt.status, 403);

  // 2. User can log out and log back in
  const logoutRes = await api('/auth/logout', { method: 'POST', token: kiranToken });
  assert.equal(logoutRes.status, 200);
  const expiredMe = await api('/auth/me', { token: kiranToken });
  assert.equal(expiredMe.status, 401);

  const loginRes = await api('/auth/login', {
    method: 'POST',
    body: { identifier: 'kiran_builder', password: 'StrongPassword@123' },
  });
  assert.equal(loginRes.status, 200);
  const kiranSession2 = loginRes.data.token;

  // 3. User can edit their profile
  const editProf = await api('/profiles/me', {
    method: 'PUT',
    token: kiranSession2,
    body: { headline: 'Building AI Logistics OS', bio: 'Shipping fast in Navi Mumbai.' },
  });
  assert.equal(editProf.status, 200);
  assert.equal(editProf.data.profile.headline, 'Building AI Logistics OS');

  // 4. User can create a project
  const createProj = await api('/projects', {
    method: 'POST',
    token: kiranSession2,
    body: {
      title: 'FreightPulse',
      tagline: 'Real-time cold-chain telemetry for Maharashtra',
      description: 'IoT sensors and predictive spoilage alerts for perishable logistics.',
      category: 'startup',
      stage: 'mvp',
      city: 'Navi Mumbai',
      state: 'Maharashtra',
      tech_stack: ['TypeScript', 'React', 'Node.js'],
      required_skills: ['Figma', 'React'],
    },
  });
  assert.equal(createProj.status, 201);
  const projectId = createProj.data.project.id;

  // 5. Project appears in discovery
  const discoverRes = await api('/projects?q=FreightPulse');
  assert.equal(discoverRes.status, 200);
  assert.ok(discoverRes.data.projects.some((p) => p.id === projectId));

  // 6. Another user can view the project
  const viewProj = await api(`/projects/${projectId}`, { token: diyaToken });
  assert.equal(viewProj.status, 200);
  assert.equal(viewProj.data.project.title, 'FreightPulse');

  // 11. User can save projects
  const saveProj = await api(`/projects/${projectId}/save`, { method: 'POST', token: diyaToken });
  assert.equal(saveProj.status, 200);
  assert.equal(saveProj.data.saved, true);

  // Create opportunity & 7. Apply for opportunity (prevent duplicate)
  const createOpp = await api('/opportunities', {
    method: 'POST',
    token: kiranSession2,
    body: {
      project_id: projectId,
      title: 'Lead Product Designer',
      role_category: 'ui_ux_designer',
      required_skills: ['Figma', 'Design Systems'],
      responsibilities: 'Design telemetry mobile views and driver dispatch flows.',
      compensation_type: 'paid',
      compensation_amount: '₹40,000 / month',
      work_mode: 'hybrid',
      city: 'Navi Mumbai',
    },
  });
  assert.equal(createOpp.status, 201);
  const oppId = createOpp.data.opportunity.id;

  const applyRes = await api(`/opportunities/${oppId}/apply`, {
    method: 'POST',
    token: diyaToken,
    body: {
      intro: 'I have 3 years designing B2B SaaS logistics workflows in Figma.',
      relevant_skills: ['Figma', 'UI/UX'],
    },
  });
  assert.equal(applyRes.status, 201);
  const appId = applyRes.data.application.id;

  // Duplicate application blocked
  const dupApply = await api(`/opportunities/${oppId}/apply`, {
    method: 'POST',
    token: diyaToken,
    body: { intro: 'Applying again should be rejected.' },
  });
  assert.equal(dupApply.status, 409);

  // 8. Project owner can review applications & update status
  const ownerApps = await api(`/opportunities/${oppId}/applications`, { token: kiranSession2 });
  assert.equal(ownerApps.status, 200);
  assert.equal(ownerApps.data.applications.length, 1);

  const acceptApp = await api(`/opportunities/applications/${appId}/status`, {
    method: 'PATCH',
    token: kiranSession2,
    body: { status: 'shortlisted' },
  });
  assert.equal(acceptApp.status, 200);

  // 9. Users can follow each other
  const followRes = await api(`/profiles/${kiranId}/follow`, { method: 'POST', token: diyaToken });
  assert.equal(followRes.status, 200);
  assert.equal(followRes.data.following, true);

  // 10. Users can create, like and comment on posts
  const postRes = await api('/posts', {
    method: 'POST',
    token: kiranSession2,
    body: { content: 'Shipping FreightPulse v1 this week! #Logistics #NaviMumbai', category: 'Startup' },
  });
  assert.equal(postRes.status, 201);
  const postId = postRes.data.post.id;

  const likeRes = await api(`/posts/${postId}/like`, { method: 'POST', token: diyaToken });
  assert.equal(likeRes.status, 200);
  assert.equal(likeRes.data.liked, true);

  const commentRes = await api(`/posts/${postId}/comments`, {
    method: 'POST',
    token: diyaToken,
    body: { content: 'Excited to see the telemetry UI!' },
  });
  assert.equal(commentRes.status, 201);

  // 10b. Repost toggle works
  const repostRes = await api(`/posts/${postId}/repost`, { method: 'POST', token: diyaToken });
  assert.equal(repostRes.status, 200);
  assert.equal(repostRes.data.reposted, true);
  assert.equal(repostRes.data.reposts_count, 1);

  // 10c. Stories create, list, react
  const storyCreate = await api('/stories', {
    method: 'POST',
    token: kiranSession2,
    body: { media_url: '/demo/cover-gridpulse.svg', media_type: 'image', caption: 'Live FreightPulse sprint!', project_id: projectId },
  });
  assert.equal(storyCreate.status, 201);
  const storyId = storyCreate.data.story.id;
  const storyList = await api('/stories', { token: diyaToken });
  assert.equal(storyList.status, 200);
  assert.ok(storyList.data.stories.some((s) => s.id === storyId));
  const storyReact = await api(`/stories/${storyId}/react`, {
    method: 'POST',
    token: diyaToken,
    body: { emoji: '🚀' },
  });
  assert.equal(storyReact.status, 200);
  assert.ok(storyReact.data.reactions['🚀'].includes(diyaId));

  // Story Heart Like triggers notification to story owner
  const storyLike = await api(`/stories/${storyId}/like`, {
    method: 'POST',
    token: diyaToken,
  });
  assert.equal(storyLike.status, 200);
  assert.equal(storyLike.data.liked, true);
  assert.equal(storyLike.data.likes_count, 1);

  const ownerStoryNotifs = await api('/notifications', { token: kiranSession2 });
  assert.equal(ownerStoryNotifs.status, 200);
  assert.ok(ownerStoryNotifs.data.notifications.some((n) => n.title === 'Story liked'));

  // Story owner can delete their story
  const storyDelete = await api(`/stories/${storyId}`, { method: 'DELETE', token: kiranSession2 });
  assert.equal(storyDelete.status, 200);
  const afterDelList = await api('/stories', { token: diyaToken });
  assert.ok(!afterDelList.data.stories.some((s) => s.id === storyId));

  // 10d. Reels feed returns seeded video reels
  const reelsFeed = await api('/posts?tab=reels');
  assert.equal(reelsFeed.status, 200);
  assert.ok(reelsFeed.data.posts.length >= 2);

  // 12. Private messaging works
  const dmStart = await api('/messages/direct', {
    method: 'POST',
    token: diyaToken,
    body: { user_id: kiranId },
  });
  assert.equal(dmStart.status, 201);
  const dmConvId = dmStart.data.conversation_id;

  const dmSend = await api(`/messages/conversations/${dmConvId}/messages`, {
    method: 'POST',
    token: diyaToken,
    body: { content: 'Hi Kiran! Just applied for the designer role.' },
  });
  assert.equal(dmSend.status, 201);

  // 13. World chat works
  const worldSend = await api('/messages/conversations/00000000-0000-4000-8000-000000000001/messages', {
    method: 'POST',
    token: kiranSession2,
    body: { content: 'Hello BUILDNEST WORLD from Navi Mumbai!' },
  });
  assert.equal(worldSend.status, 201);

  // 14. Notifications update correctly
  const kiranNotifs = await api('/notifications', { token: kiranSession2 });
  assert.equal(kiranNotifs.status, 200);
  assert.ok(kiranNotifs.data.notifications.length >= 3);

  // 15. Users can change privacy settings
  const privacyRes = await api('/profiles/me', {
    method: 'PUT',
    token: kiranSession2,
    body: { hide_location: true, who_can_message: 'connections' },
  });
  assert.equal(privacyRes.status, 200);
  assert.equal(privacyRes.data.profile.hide_location, true);

  // 16. Users can report and block accounts
  const reportRes = await api('/safety/report', {
    method: 'POST',
    token: diyaToken,
    body: { target_type: 'post', target_id: postId, reason: 'Test moderation check' },
  });
  assert.equal(reportRes.status, 201);

  const blockRes = await api(`/safety/block/${diyaId}`, { method: 'POST', token: kiranSession2 });
  assert.equal(blockRes.status, 200);
  assert.equal(blockRes.data.blocked, true);

  // Blocked user cannot start DM
  const blockedDm = await api('/messages/direct', {
    method: 'POST',
    token: diyaToken,
    body: { user_id: kiranId },
  });
  assert.equal(blockedDm.status, 403);

  // Admin can inspect platform overview
  const adminLogin = await api('/auth/login', {
    method: 'POST',
    body: { identifier: 'admin@buildnest.local', password: 'BuildNestAdmin@2026' },
  });
  assert.equal(adminLogin.status, 200);
  const adminOverview = await api('/admin/overview', { token: adminLogin.data.token });
  assert.equal(adminOverview.status, 200);
  assert.ok(adminOverview.data.reports.length >= 1);

  console.log('ALL E2E API ASSERTIONS PASSED!');
} finally {
  server.close();
  if (fs.existsSync(tmpDb)) fs.unlinkSync(tmpDb);
}
