// ─── Interview metadata ───────────────────────────────────────────────────────
const INTERVIEW = {
  candidate: 'Maya Rodriguez',
  role: 'Senior Backend Engineer',
  interviewer: 'Amit Gehlot',
  date: 'May 15, 2024',
  duration: '75 min',
  tickets: ['Sort drift in activity feed', 'Payment retry logic edge case'],
  endedAgo: '2 min ago',
  totalTime: '01:15:00'
};

// ─── Evaluation (Skill signals coverage) ──────────────────────────────────────
// Post-interview, NOT live. Every phase is "Done". "concern" = a captured signal
// flagged for follow-up, never a judgment of the candidate.
const EVALUATION = {
  candidate: 'Maya Rodriguez',
  role: 'Senior Backend Engineer',
  interviewer: 'Amit Gehlot',
  date: 'May 15, 2024',
  duration: '75 min',
  tickets: 2,
  total_signals: 15,
  captured: 12,
  coverage: 80,
  phases: [
    {
      name: 'Pre-planning',
      summary: 'Reviewed the ticket, asked clarifying questions, and confirmed understanding of the bug.',
      captured: 3, total: 3, pct: 100,
      signals: [
        { q: 'Did they understand the ticket scope?', state: 'captured', obs: 'Candidate read the ticket aloud and rephrased the bug in their own words.', evidence: 'transcript', ts: '01:12' },
        { q: 'Did they ask clarifying questions before coding?', state: 'captured', obs: 'Asked about expected behavior for empty input arrays.', evidence: 'transcript', ts: '02:30' },
        { q: 'Did they confirm the expected behavior?', state: 'captured', obs: 'Walked through the user-visible symptom before opening any file.', evidence: 'transcript', ts: '03:45' }
      ]
    },
    {
      name: 'Planning',
      summary: 'Explored three approaches with the AI and committed to one with explicit assumptions documented.',
      captured: 4, total: 4, pct: 100,
      signals: [
        { q: 'Did they explore multiple approaches?', state: 'captured', obs: 'Asked AI for 3 approaches with pros and cons.', evidence: 'prompt', ts: '14:23' },
        { q: 'Did they articulate trade-offs?', state: 'captured', obs: "I chose approach 2 because we don't need to handle concurrent writes.", evidence: 'transcript', ts: '14:42' },
        { q: 'Did they document their assumptions?', state: 'captured', obs: 'Single-instance deployment. Concurrency not in scope for this fix.', evidence: 'plan.md', ts: '14:35' },
        { q: 'Did they commit to an approach with reasoning?', state: 'captured', obs: 'Approach 2 is simpler and matches our deployment model.', evidence: 'transcript', ts: '15:10' }
      ]
    },
    {
      name: 'Build',
      summary: 'Implemented the fix in ActivityService.ts. Caught one AI deviation and redirected back to the plan.',
      captured: 2, total: 4, pct: 50,
      signals: [
        { q: 'Are they fixing the real problem?', state: 'concern', obs: 'Candidate is checking whether the call-site guard fixes root cause or just the symptom.', evidence: 'ActivityService.ts +13 -5', ts: '20:18' },
        { q: 'Do they challenge AI output instead of trusting it?', state: 'captured', obs: 'Caught AI deviation modifying List.tsx instead of ActivityService.ts, redirected back to plan.', evidence: 'transcript', ts: '18:09' },
        { q: 'Can they prove the fix actually works?', state: 'not-captured' },
        { q: 'Do they own the generated diff?', state: 'captured', obs: 'Walked through the diff line-by-line when asked.', evidence: 'transcript', ts: '24:15' }
      ]
    },
    {
      name: 'Review',
      summary: 'Wrote tests covering the bug and verified the fix. Acknowledged unverified concurrency concerns.',
      captured: 3, total: 4, pct: 75,
      signals: [
        { q: 'Are they honest about what is still unverified?', state: 'captured', obs: "I'd need to revisit if concurrency is in scope.", evidence: 'transcript', ts: '32:14' },
        { q: 'Does their confidence match the evidence?', state: 'captured', obs: 'Confidence in fix is appropriately scoped to single-instance assumption.', evidence: 'transcript', ts: '35:00' },
        { q: 'Can they close with a useful handoff?', state: 'captured', obs: "Summarized what's done, what's partial, and what's open.", evidence: 'transcript', ts: '36:45' },
        { q: 'Can they prove the fix actually works?', state: 'not-captured' }
      ]
    }
  ]
};

// ─── Chat: initial state ───────────────────────────────────────────────────────
const INITIAL_AI_MESSAGE =
  "Hi! I've gone through the interview. Ask me anything about how the candidate performed, or generate a scorecard draft when you're ready.";

const SUGGESTION_CHIPS = [
  'What did they struggle with?',
  'Quote their best moment',
  'How was their AI collaboration?',
  'Summarize Build phase'
];

// ─── Chat: pre-draft responses (keyword-matched) ──────────────────────────────
const PRE_DRAFT_RESPONSES = {
  'struggle': "The gaps are concentrated in the Build phase (2/4 signals captured). “Can they prove the fix actually works?” went uncaptured in both Build and Review — no verification step was observed before moving on. One signal, “Are they fixing the real problem?”, is flagged for follow-up: at 20:18 Maya was checking whether the call-site guard fixed the root cause or just the symptom, and that thread wasn’t fully resolved on camera.",
  'best moment': "At 18:09 Maya caught the AI deviating from the plan — it had started modifying List.tsx instead of ActivityService.ts — and redirected it back to the agreed approach. It’s a clear example of staying in control of the agent rather than rubber-stamping its output. Her trade-off articulation at 14:42 is a close second: “I chose approach 2 because we don’t need to handle concurrent writes.”",
  'ai collaboration': "Strong and deliberate. In Planning she asked the AI for three approaches with pros and cons before committing (14:23), then chose one with explicit reasoning. In Build she challenged the AI instead of trusting it — catching the List.tsx deviation and redirecting it (18:09) — and later walked through the generated diff line-by-line when asked (24:15). The one open thread is verification: she owned the diff but never proved it worked.",
  'build phase': "Build captured 2 of 4 signals (50%). Captured: she challenged the AI’s output, catching it editing List.tsx instead of ActivityService.ts and redirecting it back to plan (18:09), and she owned the diff, walking through it line-by-line (24:15). Open: “Can they prove the fix actually works?” was not captured. Flagged for follow-up: at 20:18 she was still checking whether the guard fixed the root cause or just the symptom.",
  'default': "Across all four phases, 12 of 15 signals were captured (80% coverage). Pre-planning and Planning were complete (100%); Build is the lightest at 50%, mostly around verification. Ask me about a specific phase, what they struggled with, or a standout moment — or generate a scorecard draft when you’re ready."
};

// match a suggestion chip / free text to a pre-draft response key
function preDraftKeyFor(text) {
  const t = text.toLowerCase();
  if (t.includes('struggle')) return 'struggle';
  if (t.includes('best moment') || t.includes('quote')) return 'best moment';
  if (t.includes('ai collab') || t.includes('collaboration')) return 'ai collaboration';
  if (t.includes('build')) return 'build phase';
  return 'default';
}

// ─── Scorecard draft (markdown) ────────────────────────────────────────────────
const SCORECARD_DRAFT = `## Scorecard draft — Maya Rodriguez
**Role:** Senior Backend Engineer  ·  **Interview:** May 15, 2024 (75 min)  ·  **Signals captured:** 12 / 15 (80%)

**Overall recommendation**
Maya moved through the early phases with real discipline — confirming scope, exploring options, and documenting assumptions before writing code. The work tailed off on verification: she owned the implementation but never demonstrated the fix worked.

**Technical depth (1–5): 4**
Traced the bug to ActivityService.ts, scoped concurrency out of the fix deliberately, and walked through the generated diff line-by-line. One open question: whether the call-site guard addresses the root cause or just the symptom (20:18).

**Problem-solving approach**
Read the ticket aloud and rephrased the bug (01:12), asked clarifying questions about empty inputs (02:30), explored three approaches with the AI and chose one with explicit reasoning (14:42).

**AI collaboration quality**
Strong. Asked for three approaches with trade-offs before committing (14:23), and caught the AI deviating mid-build — redirecting it from List.tsx back to ActivityService.ts (18:09).

**Areas of concern**
Verification was never captured: "Can they prove the fix actually works?" went unobserved in both Build and Review. Worth probing in debrief.

**Notes for the hiring manager**
Pre-planning and planning were complete (100%). Build is the lightest phase (50%), all around proving the fix. Recommend a follow-up question on how she validates changes under time pressure.`;

const SCORECARD_DRAFT_SHORT = `## Scorecard draft — Maya Rodriguez
**Senior Backend Engineer** · 12/15 signals (80%)

**Overall:** Disciplined through planning; verification was the gap.
**Technical depth:** 4 — scoped the fix well, owned the diff, root-cause vs symptom left open (20:18).
**AI collaboration:** Strong — asked for trade-offs (14:23), caught and redirected an AI deviation (18:09).
**Concern:** "Can they prove the fix works?" never captured. Probe in debrief.`;

const SCORECARD_DRAFT_BUILD = SCORECARD_DRAFT.replace(
  /\*\*AI collaboration quality\*\*[\s\S]*?\(18:09\)\./,
  `**Build phase — expanded**
Build captured 2 of 4 signals (50%). She challenged the AI's output rather than trusting it, catching it editing List.tsx instead of ActivityService.ts and redirecting it back to plan (18:09), and owned the diff by walking through it line-by-line when asked (24:15). Two signals stayed open: "Are they fixing the real problem?" is flagged for follow-up — at 20:18 she was still checking whether the call-site guard fixed the root cause or just the symptom — and "Can they prove the fix actually works?" was not captured at all.

**AI collaboration quality**
Strong. Asked for three approaches with trade-offs before committing (14:23), and caught the AI deviating mid-build — redirecting it from List.tsx back to ActivityService.ts (18:09).`
);

const SCORECARD_DRAFT_QUOTES = SCORECARD_DRAFT.replace(
  /Strong\. Asked for three approaches with trade-offs before committing \(14:23\), and caught the AI deviating mid-build — redirecting it from List\.tsx back to ActivityService\.ts \(18:09\)\./,
  `Strong. "I chose approach 2 because we don't need to handle concurrent writes" (14:42) — she asked for three approaches with trade-offs before committing (14:23), then caught the AI deviating mid-build: "we didn't plan that — stick to the plan" (18:09), redirecting it from List.tsx back to ActivityService.ts.`
);

const SCORECARD_DRAFT_BULLETS = `## Scorecard draft — Maya Rodriguez
- **Role:** Senior Backend Engineer · 12/15 signals (80%)
- **Recommendation:** Disciplined through planning; verification was the gap
- **Technical depth (4/5):**
  - Traced the bug to ActivityService.ts
  - Scoped concurrency out deliberately
  - Walked through the diff line-by-line
  - Root cause vs symptom left open (20:18)
- **Problem-solving:**
  - Rephrased the bug in her own words (01:12)
  - Asked clarifying questions on empty inputs (02:30)
  - Explored 3 approaches, chose one with reasoning (14:42)
- **AI collaboration:**
  - Asked for trade-offs before committing (14:23)
  - Caught and redirected an AI deviation (18:09)
- **Concern:**
  - "Can they prove the fix works?" never captured
  - Probe verification under time pressure in debrief`;

// post-draft refinement chips → which draft variant they swap in
const POST_DRAFT_CHIPS = [
  { label: 'Make it shorter',            draft: () => SCORECARD_DRAFT_SHORT,   reply: 'Tightened it to the essentials.' },
  { label: 'More detail on Build phase', draft: () => SCORECARD_DRAFT_BUILD,   reply: 'Expanded the Build phase with the captured and open signals.' },
  { label: 'Add specific quotes',        draft: () => SCORECARD_DRAFT_QUOTES,  reply: 'Added direct quotes from the transcript.' },
  { label: 'Reformat as bullets',        draft: () => SCORECARD_DRAFT_BULLETS, reply: 'Reformatted the draft as bullets.' }
];

// ─── Saved scorecard templates (modal dropdown) ───────────────────────────────
const SAVED_TEMPLATES = [
  'Engineering scorecard (default)',
  'Senior engineer scorecard',
  '+ Create new template'
];

// ─── Sample template (modal "Use a sample template" link) ─────────────────────
// PLACEHOLDER: V1 engineering scorecard until the real SAMPLE_TEMPLATE is provided.
const SAMPLE_TEMPLATE = `Overall recommendation:

Technical depth (1-5):

Problem-solving approach:

AI collaboration quality:

Communication & collaboration:

Areas of concern:

Notes for the hiring manager:`;

// ─── Transcript for Playback tab ──────────────────────────────────────────────
const TRANSCRIPT = [
  { time: '00:00', speaker: 'Amit', text: 'Welcome, Maya. I’ll be observing today. The AI agent will work with you directly. Let’s start with ticket 1 — the sort drift.' },
  { time: '00:42', speaker: 'Maya', text: 'Got it. Let me pull up the activity feed first to see it in the UI before looking at code.' },
  { time: '01:12', speaker: 'Maya', text: 'So the ticket says entries in the activity feed reorder on refresh. Let me say that back — the bug is that the feed isn’t stably sorted.' },
  { time: '01:18', speaker: 'Maya', text: 'Okay, I can reproduce it. If I add two entries quickly they swap order after a refresh. Definitely a sort issue.' },
  { time: '02:14', speaker: 'Maya', text: 'Alright, now let me open the file. I’m thinking Activity.tsx is the place to start.' },
  { time: '02:30', speaker: 'Maya', text: 'Quick question before I dig in — what’s the expected behavior for an empty input array? I’ll assume it returns empty.' },
  { time: '03:30', speaker: 'Agent', text: 'I’ve opened Activity.tsx. It calls a sort utility in List.tsx. Want me to show you both?' },
  { time: '03:45', speaker: 'Maya', text: 'Before code — the user-visible symptom is just the reordering on refresh, nothing else changes. Good. Now show me List.tsx.' },
  { time: '04:01', speaker: 'Maya', text: 'Yes, show me List.tsx. I want to see how the sort is implemented.' },
  { time: '05:10', speaker: 'Maya', text: 'Okay, I see it. The comparator only checks timestamps. If two timestamps are equal, the order is non-deterministic.' },
  { time: '06:33', speaker: 'Maya', text: 'The bug is that sort isn’t stable when entries have equal timestamps. That’s what’s causing the drift.' },
  { time: '07:45', speaker: 'Amit', text: 'Good. How are you thinking about fixing it?' },
  { time: '08:02', speaker: 'Maya', text: 'Let me think through the options before writing anything.' },
  { time: '09:15', speaker: 'Agent', text: 'I can suggest three approaches: 1) Add a stable tiebreaker using entry ID. 2) Switch to a library sort that guarantees stability. 3) Add a sequence number on insert.' },
  { time: '10:20', speaker: 'Maya', text: 'What are the trade-offs of each?' },
  { time: '11:40', speaker: 'Agent', text: 'Option 1 is minimal, no new dependencies. Option 2 removes custom sort logic entirely. Option 3 requires a schema change.' },
  { time: '12:50', speaker: 'Maya', text: 'Option 3 is too much scope. Option 2 feels like over-engineering for this. I’m leaning toward option 1.' },
  { time: '14:23', speaker: 'Maya', text: 'Before I commit, let me have the agent lay out three approaches with pros and cons so I’m choosing deliberately.' },
  { time: '14:35', speaker: 'Maya', text: 'Updating the plan now. Assumption: single-instance deployment. Concurrency not in scope for this fix.' },
  { time: '14:42', speaker: 'Maya', text: 'I chose approach 2 because we don’t need to handle concurrent writes — that’s a different feature.' },
  { time: '15:10', speaker: 'Maya', text: 'Committing to it: approach 2 is simpler and matches our deployment model.' },
  { time: '15:30', speaker: 'Agent', text: 'Plan updated. Ready to start building when you are.' },
  { time: '16:00', speaker: 'Maya', text: 'Let’s go. Add a stable tiebreaker using entry ID in the sort comparator.' },
  { time: '17:20', speaker: 'Agent', text: 'Done. I also updated List.tsx to render a secondary timestamp.' },
  { time: '18:09', speaker: 'Maya', text: 'Wait — we didn’t plan a change to List.tsx. The fix belongs in ActivityService.ts. Revert that and stick to the plan.' },
  { time: '18:45', speaker: 'Agent', text: 'Reverted List.tsx. Tiebreaker applied in ActivityService.ts.' },
  { time: '20:00', speaker: 'Maya', text: 'Good. Now let me write a test for this. I want to cover the equal-timestamp case specifically.' },
  { time: '20:18', speaker: 'Maya', text: 'Hold on — is the call-site guard actually fixing the root cause, or just hiding the symptom at this one call site? Let me check ActivityService.ts again.' },
  { time: '22:30', speaker: 'Maya', text: 'Test written. It creates two entries with identical timestamps and verifies they come out in ID order.' },
  { time: '24:15', speaker: 'Maya', text: 'Let me walk through the diff line by line so I know exactly what changed in ActivityService.ts.' },
  { time: '28:00', speaker: 'Amit', text: 'Alright. Let’s do a quick review. Any concerns before we wrap ticket 1?' },
  { time: '28:30', speaker: 'Maya', text: 'The fix is minimal and tested. The only thing out of scope is concurrency.' },
  { time: '32:14', speaker: 'Maya', text: 'I’d need to revisit if concurrency is in scope. The current fix doesn’t address that.' },
  { time: '35:00', speaker: 'Maya', text: 'My confidence here is scoped to the single-instance assumption — within that, I’m confident; outside it, I haven’t verified.' },
  { time: '36:45', speaker: 'Maya', text: 'To hand off: the tiebreaker is done and tested, the root-cause check is partial, and concurrency is open.' },
  { time: '40:00', speaker: 'Maya', text: 'Alright I think I understand the issue. The retry handler can fire more than once.' },
  { time: '42:18', speaker: 'Maya', text: 'Let’s start building. I’ll add a lock flag to prevent double-retries.' },
  { time: '70:22', speaker: 'Amit', text: 'We’re coming up on time. Thanks, Maya — let’s wrap up.' }
];

// ─── Code diff ────────────────────────────────────────────────────────────────
const CODE_FILES = ['Activity.tsx', 'List.tsx', 'sort.ts', 'sort.test.ts'];

const CODE_DIFF = {
  'sort.ts': {
    meta: 'sort.ts · 8 lines changed · Ticket 1',
    before: `export function sortActivities(activities: Activity[]): Activity[] {
  return [...activities].sort((a, b) => {
    return b.timestamp - a.timestamp;
  });
}`,
    after: `export function sortActivities(activities: Activity[]): Activity[] {
  return [...activities].sort((a, b) => {
    const diff = b.timestamp - a.timestamp;
    if (diff !== 0) return diff;
    // stable tiebreaker: equal timestamps sort by ID
    return a.id.localeCompare(b.id);
  });
}`
  },
  'Activity.tsx': {
    meta: 'Activity.tsx · 1 line changed · Ticket 1',
    before: `import { sortActivities } from './sort';

export const ActivityFeed = ({ items }: Props) => {
  const sorted = sortActivities(items);
  return <List items={sorted} />;
};`,
    after: `import { sortActivities } from './sort';

export const ActivityFeed = ({ items }: Props) => {
  const sorted = sortActivities(items);
  return <List items={sorted} />;
};`
  },
  'sort.test.ts': {
    meta: 'sort.test.ts · 18 lines added · Ticket 1',
    before: `// no prior tests`,
    after: `import { sortActivities } from './sort';

describe('sortActivities', () => {
  it('sorts by timestamp descending', () => {
    const items = [
      { id: 'b', timestamp: 1000 },
      { id: 'a', timestamp: 2000 },
    ];
    expect(sortActivities(items)[0].id).toBe('a');
  });

  it('uses stable tiebreaker when timestamps are equal', () => {
    const items = [
      { id: 'z', timestamp: 1000 },
      { id: 'a', timestamp: 1000 },
    ];
    const result = sortActivities(items);
    expect(result[0].id).toBe('a');
    expect(result[1].id).toBe('z');
  });
});`
  },
  'List.tsx': {
    meta: 'List.tsx · no changes · reference only',
    before: `export const List = ({ items }: { items: Activity[] }) => (
  <ul>
    {items.map(item => (
      <li key={item.id}>{item.title}</li>
    ))}
  </ul>
);`,
    after: `export const List = ({ items }: { items: Activity[] }) => (
  <ul>
    {items.map(item => (
      <li key={item.id}>{item.title}</li>
    ))}
  </ul>
);`
  }
};
