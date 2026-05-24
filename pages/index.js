import { useState, useEffect, useCallback, useRef } from 'react';
import { createClient } from '@supabase/supabase-js';

/**
 * Supabase replaces Claude artifact window.storage:
 *   jsp3-c  → profiles (role=candidate) + assessments
 *   jsp3-s  → quiz_config.criteria.submitter (+ admin_meta fallback)
 *   jsp3-crit → quiz_config.criteria.list
 *   jsp3-auth → Supabase Auth session (admin role only)
 */

function getSupabase() {
  if (!globalThis.__jspSupabase) {
    globalThis.__jspSupabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }
  return globalThis.__jspSupabase;
}

function emptySubmitter() {
  return { name: '', designation: '', contact: '', notes: '' };
}

function normalizeCriterion(c) {
  if (!c) return null;
  return {
    id: c.id,
    name: c.name || c.title || '',
    icon: c.icon || '•',
    pri: c.pri || 'CRITERION',
    col: c.col || '#6b7280',
    q: (c.q || c.questions || []).map((q) => ({
      t: q.t || q.text || '',
      p: Number(q.p ?? q.points ?? 0),
    })),
  };
}

function normalizeCriteria(raw) {
  if (!raw) return CRITERIA;
  if (Array.isArray(raw)) {
    const list = raw.map(normalizeCriterion).filter(Boolean);
    return list.length ? list : CRITERIA;
  }
  if (raw.list && Array.isArray(raw.list)) {
    const list = raw.list.map(normalizeCriterion).filter(Boolean);
    return list.length ? list : CRITERIA;
  }
  return CRITERIA;
}

function parseQuizConfig(criteriaField) {
  if (!criteriaField) {
    return { criteria: CRITERIA, submitter: null };
  }
  if (Array.isArray(criteriaField)) {
    return { criteria: normalizeCriteria(criteriaField), submitter: null };
  }
  return {
    criteria: normalizeCriteria(criteriaField.list || criteriaField),
    submitter: criteriaField.submitter || null,
  };
}

function normalizeFlags(flags = {}) {
  const out = {};
  Object.entries(flags).forEach(([k, v]) => {
    if (v) out[String(k)] = true;
  });
  return out;
}

async function saveQuizBundle(criteriaList, submitterInfo) {
  const supabase = getSupabase();
  const { error } = await supabase.from('quiz_config').upsert({
    id: 1,
    criteria: { list: criteriaList, submitter: submitterInfo },
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

const R = '#C8102E';
const DR = '#8B0000';
const W = '#fff';
const CR = '#FFF8F0';
const TX = '#1a1a1a';
const GR = '#6b7280';
const LG = '#e5e7eb';
const BG = '#f3f4f6';

const DISTRICTS = [
  'Alluri Sitharama Raju', 'Anakapalli', 'Anantapur', 'Annamayya', 'Bapatla',
  'Chittoor', 'Dr. B.R. Ambedkar Konaseema', 'East Godavari', 'Eluru', 'Guntur',
  'Kakinada', 'Krishna', 'Kurnool', 'Nandyal', 'NTR', 'Palnadu',
  'Parvathipuram Manyam', 'Prakasam', 'Sri Potti Sriramulu Nellore', 'Sri Sathya Sai',
  'Srikakulam', 'Tirupati', 'Visakhapatnam', 'Vizianagaram', 'West Godavari', 'YSR Kadapa',
];

const CASTES = [
  'Kapu', 'Kamma', 'Reddy', 'Velama', 'BC-Yadava', 'BC-Chakali', 'BC-Kummari',
  'BC-Padmasali', 'BC-Balija', 'BC-Mudaliar', 'SC-Mala', 'SC-Madiga', 'SC-Yerukala',
  'ST-Koya', 'ST-Savara', 'ST-Jatapu', 'Muslim', 'Christian', 'Other BC', 'Other SC',
  'Other ST', 'Other/General',
];

const CRITERIA = [
  {
    id: 1, name: 'Loyalty to JanaSena', icon: '🎯', pri: 'NON-NEGOTIABLE', col: '#dc2626',
    q: [
      { t: 'Joined JanaSena before 2019 elections?', p: 4 },
      { t: 'Active during YSRCP rule 2019-2024 despite threats?', p: 3 },
      { t: 'Never supported or campaigned for any other party?', p: 2 },
      { t: 'Attended 80%+ party programs in last 2 years?', p: 1 },
    ],
  },
  {
    id: 2, name: 'Party Discipline', icon: '⚖️', pri: 'NON-NEGOTIABLE', col: '#dc2626',
    q: [
      { t: "Never contradicted party's official position?", p: 4 },
      { t: 'Never attended rival party event?', p: 3 },
      { t: 'Follows chain of command?', p: 3 },
    ],
  },
  {
    id: 3, name: 'Organizational Ability', icon: '🏛️', pri: 'CORE OPERATIONAL', col: '#f97316',
    q: [
      { t: 'Built structured party unit with booth/mandal presidents?', p: 4 },
      { t: 'Conducts regular meetings with agenda & action points?', p: 3 },
      { t: 'Ran constituency-wide program end-to-end in last year?', p: 2 },
      { t: 'Can delegate work effectively?', p: 1 },
    ],
  },
  {
    id: 4, name: 'Faction Management', icon: '🤝', pri: 'CORE OPERATIONAL', col: '#f97316',
    q: [
      { t: 'All mandal presidents accept working under him?', p: 4 },
      { t: 'Resolved internal party dispute in last 2 years?', p: 3 },
      { t: 'Can organize meeting where all rival factions attend?', p: 3 },
    ],
  },
  {
    id: 5, name: 'Political Knowledge', icon: '🧠', pri: 'FIELD INTELLIGENCE', col: '#ca8a04',
    q: [
      { t: 'Knows voter % by caste in 5 mandals without notes?', p: 3 },
      { t: 'Can name 2019-2024 swing communities and why?', p: 3 },
      { t: "Understands TDP MLA's base and JSP positioning?", p: 2 },
      { t: 'Knows BC/SC/minority leaders per mandal?', p: 2 },
    ],
  },
  {
    id: 6, name: 'Party Program Presence', icon: '📣', pri: 'PROOF OF WORK', col: '#ca8a04',
    q: [
      { t: 'Attended 90%+ programs in last 2 years?', p: 3 },
      { t: 'Organised 2+ constituency programs in last year?', p: 4 },
      { t: 'Programs include workers from ALL communities?', p: 3 },
    ],
  },
  {
    id: 7, name: 'Public Image', icon: '👁️', pri: 'BRAND ALIGNMENT', col: '#2563eb',
    q: [
      { t: '3 random citizens speak positively about him?', p: 4 },
      { t: 'No criminal FIR ever registered?', p: 3 },
      { t: 'Known for helping without taking money?', p: 3 },
    ],
  },
  {
    id: 8, name: 'Development Follow-Up', icon: '🏗️', pri: 'VOTER CONNECTION', col: '#2563eb',
    q: [
      { t: 'Maintains written list of pending government work?', p: 4 },
      { t: "Visited Collector's office 3+ times in last year?", p: 3 },
      { t: 'Can name 3 pending schemes and status without notes?', p: 3 },
    ],
  },
  {
    id: 9, name: 'Communication', icon: '🎙️', pri: 'EXTERNAL FACING', col: '#6b7280',
    q: [
      { t: 'Can deliver 3-min Telugu statement without prep?', p: 4 },
      { t: 'Can explain schemes to a farmer in simple language?', p: 3 },
      { t: 'Holds composure under hostile questions?', p: 3 },
    ],
  },
  {
    id: 10, name: 'Social Media', icon: '📱', pri: 'SUPPORTING TOOL', col: '#6b7280',
    q: [
      { t: 'Posts 4+ original constituency content per week?', p: 3 },
      { t: 'WhatsApp broadcast reaching 200+ active workers?', p: 3 },
      { t: 'Countered false narrative within 24hrs at least once?', p: 2 },
      { t: 'No old controversial caste/religious posts?', p: 2 },
    ],
  },
];

const FLAGS = [
  { id: 1, t: 'Active criminal case — assault, land grabbing, extortion, fraud', s: 'instant' },
  { id: 2, t: 'Joined JSP only after June 4, 2024 election results', s: 'instant' },
  { id: 3, t: 'Received money/land/cover from YSRCP during 2019-2024', s: 'instant' },
  { id: 4, t: 'Posted content against PK garu, JSP leadership, or NDA', s: 'instant' },
  { id: 5, t: 'Openly fighting with TDP MLA or NDA partner', s: 'instant' },
  { id: 6, t: "Defied district president's formal decisions", s: 'high' },
  { id: 7, t: 'Zero presence in SC/BC-dominant mandals', s: 'high' },
  { id: 8, t: 'Takes commissions on government contracts', s: 'high' },
  { id: 9, t: 'Promotes only family members into positions', s: 'high' },
  { id: 10, t: 'Absent during critical 2024 campaign weeks', s: 'review' },
  { id: 11, t: 'Ignores calls from district/state party office', s: 'review' },
  { id: 12, t: 'Posts inflammatory caste/religious content', s: 'review' },
];

const DECS = [
  { min: 80, max: 100, l: 'APPOINT IMMEDIATELY', sh: 'Appoint', c: '#16a34a' },
  { min: 65, max: 79, l: 'APPOINT WITH MONITORING', sh: 'Monitor', c: '#ca8a04' },
  { min: 50, max: 64, l: 'KEEP IN RESERVE', sh: 'Reserve', c: '#2563eb' },
  { min: 0, max: 49, l: 'REJECT FOR NOW', sh: 'Reject', c: '#dc2626' },
];

const ACTION_STEPS = [
  {
    min: 80,
    steps: [
      'Appoint within 7 days',
      'Brief with district president',
      'Set 3 Month-1 targets',
      'Monthly check-in',
      'Introduce to TDP MLA/NDA coordinator',
    ],
  },
  {
    min: 65,
    steps: [
      '90-day trial appointment',
      'Assign senior mentor',
      'Set 2 measurable targets',
      'Review at Day 45 and 90',
    ],
  },
  {
    min: 50,
    steps: [
      'Do not appoint now',
      'Assign non-in-charge role',
      '6-month performance period',
      'Re-evaluate before elections',
    ],
  },
  {
    min: 0,
    steps: [
      'Communicate privately',
      'Keep as regular worker',
      'Explain 2 areas to improve',
      'Review after 1-2 years',
    ],
  },
];

function flagOn(flags, id) {
  return !!(flags?.[id] || flags?.[String(id)]);
}

function maxScore(criteria) {
  return criteria.reduce((t, c) => t + c.q.reduce((s, q) => s + q.p, 0), 0);
}

function sc(answers = {}, criteria) {
  return criteria.reduce(
    (t, c) => t + c.q.reduce((s, q, i) => s + (answers[`${c.id}-${i}`] === true ? q.p : 0), 0),
    0
  );
}

function hi(flags = {}) {
  return FLAGS.filter((x) => x.s === 'instant').some((x) => flagOn(flags, x.id));
}

function hc(flags = {}) {
  return FLAGS.filter((x) => x.s === 'high' && flagOn(flags, x.id)).length;
}

function gd(score, flags = {}) {
  if (hi(flags)) return { l: 'DISQUALIFIED', sh: 'Disq.', c: '#dc2626' };
  if (hc(flags) >= 2 && score >= 80) return DECS[1];
  return DECS.find((d) => score >= d.min && score <= d.max) || DECS[3];
}

function nc(id) {
  return {
    id,
    name: '',
    district: '',
    constituency: '',
    mandal: '',
    town: '',
    village: '',
    caste: '',
    post: '',
    phone: '',
    address: '',
    notes: '',
    answers: {},
    remarks: {},
    flags: {},
    ts: new Date().toISOString(),
  };
}

function toCandidate(profile, assessment) {
  return {
    id: profile.id,
    name: profile.full_name || '',
    district: profile.district || '',
    constituency: profile.constituency || '',
    mandal: profile.mandal || '',
    town: profile.town || '',
    village: profile.village || '',
    caste: profile.caste || '',
    post: profile.post_aspiring || '',
    phone: profile.phone || '',
    address: profile.address || '',
    notes: profile.notes || '',
    answers: assessment?.answers || {},
    remarks: assessment?.remarks || {},
    flags: normalizeFlags(assessment?.flags),
    ts: profile.created_at || new Date().toISOString(),
  };
}

const inp = {
  width: '100%',
  padding: '10px 14px',
  background: W,
  border: `2px solid ${LG}`,
  borderRadius: 8,
  color: TX,
  fontSize: 14,
  boxSizing: 'border-box',
  outline: 'none',
  fontFamily: 'system-ui',
  marginBottom: 10,
};

const CSS = `*{box-sizing:border-box;margin:0}body{font-family:system-ui,sans-serif;background:${BG}}button{font-family:system-ui,sans-serif}::-webkit-scrollbar{width:5px}::-webkit-scrollbar-thumb{background:#ccc;border-radius:5px}`;

function Bar({ v, max, col = R, h = 6 }) {
  return (
    <div style={{ height: h, background: LG, borderRadius: h, overflow: 'hidden' }}>
      <div
        style={{
          height: '100%',
          width: `${Math.min(100, Math.round((v / Math.max(max, 1)) * 100))}%`,
          background: col,
          borderRadius: h,
          transition: 'width .3s',
        }}
      />
    </div>
  );
}

function Badge({ l, c, sm }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: sm ? '2px 8px' : '3px 12px',
        borderRadius: 20,
        background: `${c}18`,
        color: c,
        border: `1px solid ${c}44`,
        fontSize: sm ? 9 : 11,
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {l}
    </span>
  );
}

function Ring({ score, flags = {}, max, size = 72 }) {
  const d = gd(score, flags);
  const mx = max || 100;
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const pct = score / mx;
  return (
    <div style={{ textAlign: 'center' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={LG} strokeWidth={6} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={d.c}
          strokeWidth={6}
          strokeDasharray={`${circ * pct} ${circ}`}
          strokeDashoffset={circ * 0.25}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'all .5s' }}
        />
        <text x={size / 2} y={size / 2 - 2} textAnchor="middle" fill={d.c} fontSize={size * 0.22} fontWeight={900}>
          {score}
        </text>
        <text x={size / 2} y={size / 2 + 12} textAnchor="middle" fill={GR} fontSize={size * 0.12}>
          /{mx}
        </text>
      </svg>
      <div style={{ fontSize: 9, fontWeight: 800, color: d.c, marginTop: 2 }}>{d.sh}</div>
    </div>
  );
}

function Btn({ children, onClick, disabled, full, outline, color = R, style: s = {} }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: '10px 20px',
        background: outline ? 'transparent' : disabled ? LG : color,
        color: outline ? color : W,
        border: outline ? `2px solid ${color}` : 'none',
        borderRadius: 8,
        fontWeight: 700,
        fontSize: 13,
        cursor: disabled ? 'not-allowed' : 'pointer',
        width: full ? '100%' : 'auto',
        opacity: disabled ? 0.5 : 1,
        ...s,
      }}
    >
      {children}
    </button>
  );
}

function Header({ view, setView, count, active, setActive, onLogout }) {
  const tabs = [
    { id: 'dashboard', icon: '📊', l: 'Dashboard' },
    { id: 'candidates', icon: '👥', l: 'Candidates' },
    { id: 'compare', icon: '⚖️', l: 'Compare' },
    { id: 'editor', icon: '✏️', l: "Edit Q's" },
    { id: 'submit', icon: '🏛️', l: 'Submit' },
  ];
  return (
    <div style={{ position: 'sticky', top: 0, zIndex: 100 }}>
      <div
        style={{
          background: `linear-gradient(135deg,${R},${DR})`,
          padding: '14px 16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              width: 36,
              height: 36,
              background: 'rgba(255,255,255,.2)',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 18,
            }}
          >
            🚩
          </div>
          <div>
            <div style={{ color: W, fontWeight: 900, fontSize: 16 }}>JanaSena Party</div>
            <div style={{ color: 'rgba(255,255,255,.7)', fontSize: 10 }}>Member to Leader · Admin Portal</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: 'rgba(255,255,255,.6)', fontSize: 11 }}>{count} candidates</span>
          <button
            type="button"
            onClick={onLogout}
            style={{
              background: 'rgba(255,255,255,.2)',
              border: 'none',
              borderRadius: 6,
              padding: '5px 10px',
              color: W,
              fontSize: 11,
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            Sign Out
          </button>
        </div>
      </div>
      <div style={{ display: 'flex', background: W, borderBottom: `2px solid ${LG}`, overflowX: 'auto' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setActive(null);
              setView(t.id);
            }}
            style={{
              flex: 1,
              minWidth: 68,
              padding: '10px 4px',
              border: 'none',
              background: 'transparent',
              color: view === t.id && !active ? R : GR,
              fontWeight: view === t.id && !active ? 800 : 400,
              fontSize: 11,
              cursor: 'pointer',
              borderBottom: `3px solid ${view === t.id && !active ? R : 'transparent'}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <span style={{ fontSize: 16 }}>{t.icon}</span>
            {t.l}
          </button>
        ))}
        {active && (
          <button
            type="button"
            style={{
              flex: 1,
              minWidth: 68,
              padding: '10px 4px',
              border: 'none',
              background: 'transparent',
              color: R,
              fontWeight: 800,
              fontSize: 11,
              borderBottom: `3px solid ${R}`,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 2,
            }}
          >
            <span style={{ fontSize: 16 }}>📝</span>
            {active.name?.slice(0, 8) || 'Edit'}
          </button>
        )}
      </div>
    </div>
  );
}

function CandidateCard({ c, crit, onEdit, onDelete }) {
  const score = sc(c.answers, crit);
  const d = gd(score, c.flags);
  const mx = maxScore(crit);
  const ans = crit.reduce(
    (t, cr) => t + cr.q.filter((_, i) => c.answers?.[`${cr.id}-${i}`] !== undefined).length,
    0
  );
  const tot = crit.reduce((t, cr) => t + cr.q.length, 0);
  const fc = Object.values(c.flags || {}).filter(Boolean).length;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onEdit}
      onKeyDown={(e) => e.key === 'Enter' && onEdit()}
      style={{
        background: W,
        border: `1px solid ${LG}`,
        borderRadius: 12,
        padding: 14,
        cursor: 'pointer',
        marginBottom: 10,
        boxShadow: '0 1px 3px rgba(0,0,0,.06)',
        borderLeft: `4px solid ${d.c}`,
      }}
    >
      <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <Ring score={score} flags={c.flags} max={mx} size={56} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontWeight: 800,
              color: TX,
              fontSize: 14,
              marginBottom: 2,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {c.name || 'Unnamed'}
          </div>
          <div style={{ fontSize: 11, color: GR, marginBottom: 4 }}>
            {c.post || '—'} · {c.constituency || '—'} · {c.district || '—'}
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <Badge l={d.l || d.sh} c={d.c} sm />
            {fc > 0 && (
              <span style={{ fontSize: 10, color: '#dc2626', fontWeight: 700 }}>🚩{fc}</span>
            )}
            <span style={{ fontSize: 10, color: GR }}>
              {ans}/{tot} answered
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (confirm('Delete?')) onDelete(c.id);
          }}
          style={{
            background: 'transparent',
            border: '1px solid #dc262633',
            borderRadius: 6,
            padding: '3px 8px',
            color: '#dc2626',
            fontSize: 10,
            cursor: 'pointer',
          }}
        >
          ✕
        </button>
      </div>
      <div style={{ marginTop: 8 }}>
        <Bar v={score} max={mx} col={d.c} h={4} />
      </div>
    </div>
  );
}

function ProfileForm({ c, onChange, onNext }) {
  const set = (k, v) => onChange({ ...c, [k]: v });
  const isOk = c.name && c.district && c.phone;

  const F = ({ label, k, ph, type = 'text', full }) => (
    <div style={full ? { gridColumn: '1 / -1' } : {}}>
      <label
        style={{
          fontSize: 11,
          color: GR,
          fontWeight: 700,
          display: 'block',
          marginBottom: 4,
          textTransform: 'uppercase',
        }}
      >
        {label}
      </label>
      {type === 'sel-d' ? (
        <select value={c[k] || ''} onChange={(e) => set(k, e.target.value)} style={{ ...inp, marginBottom: 0 }}>
          <option value="">Select District</option>
          {DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      ) : type === 'sel-c' ? (
        <select value={c[k] || ''} onChange={(e) => set(k, e.target.value)} style={{ ...inp, marginBottom: 0 }}>
          <option value="">Select Caste</option>
          {CASTES.map((x) => (
            <option key={x} value={x}>
              {x}
            </option>
          ))}
        </select>
      ) : type === 'ta' ? (
        <textarea
          value={c[k] || ''}
          onChange={(e) => set(k, e.target.value)}
          placeholder={ph}
          style={{ ...inp, minHeight: 60, resize: 'vertical', marginBottom: 0 }}
        />
      ) : (
        <input
          value={c[k] || ''}
          onChange={(e) => set(k, e.target.value)}
          placeholder={ph}
          style={{ ...inp, marginBottom: 0 }}
        />
      )}
    </div>
  );

  return (
    <div>
      <div
        style={{
          fontWeight: 800,
          color: R,
          fontSize: 14,
          marginBottom: 12,
          paddingBottom: 8,
          borderBottom: `2px solid ${R}22`,
        }}
      >
        👤 Personal Details
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: 10,
          marginBottom: 16,
        }}
      >
        <F label="Full Name *" k="name" ph="Full name" full />
        <F label="Phone *" k="phone" ph="Mobile" />
        <F label="Caste" k="caste" type="sel-c" />
        <F label="District *" k="district" type="sel-d" />
        <F label="Constituency" k="constituency" ph="Constituency" />
        <F label="Mandal" k="mandal" ph="Mandal" />
        <F label="Town" k="town" ph="Town" />
        <F label="Village" k="village" ph="Village" />
        <F label="Post Aspiring" k="post" ph="e.g. Constituency In-Charge" full />
        <F label="Address" k="address" type="ta" ph="Full address..." full />
        <F label="Notes" k="notes" type="ta" ph="Background, strengths, concerns..." full />
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, flexWrap: 'wrap' }}>
        <Btn outline onClick={() => onChange({ ...c })}>
          💾 Save
        </Btn>
        {isOk && onNext && <Btn onClick={onNext}>Continue to Scorecard →</Btn>}
      </div>
    </div>
  );
}

function ScorecardForm({ c, crit, onChange }) {
  const [open, setOpen] = useState(null);
  const setA = (k, v) => onChange({ ...c, answers: { ...c.answers, [k]: v } });
  const setR = (k, v) => onChange({ ...c, remarks: { ...c.remarks, [k]: v } });
  const score = sc(c.answers, crit);
  const d = gd(score, c.flags);
  const mx = maxScore(crit);

  return (
    <div>
      <div
        style={{
          background: W,
          borderRadius: 12,
          border: `1px solid ${LG}`,
          padding: 16,
          marginBottom: 12,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          boxShadow: '0 1px 3px rgba(0,0,0,.06)',
        }}
      >
        <div>
          <div style={{ fontSize: 11, color: GR }}>Total Score</div>
          <div style={{ fontSize: 28, fontWeight: 900, color: d.c }}>
            {score}
            <span style={{ fontSize: 13, color: GR }}>/{mx}</span>
          </div>
          <Badge l={d.l || d.sh} c={d.c} />
        </div>
        <Ring score={score} flags={c.flags} max={mx} size={64} />
      </div>
      {crit.map((cr) => {
        const s = cr.q.reduce((sum, q, i) => sum + (c.answers?.[`${cr.id}-${i}`] === true ? q.p : 0), 0);
        const cmx = cr.q.reduce((sum, q) => sum + q.p, 0);
        const p = s / cmx;
        const col = p >= 0.8 ? '#16a34a' : p >= 0.5 ? '#ca8a04' : '#dc2626';
        const isO = open === cr.id;
        return (
          <div
            key={cr.id}
            style={{
              background: W,
              border: `1px solid ${isO ? `${cr.col}66` : LG}`,
              borderRadius: 10,
              marginBottom: 8,
              overflow: 'hidden',
              boxShadow: '0 1px 2px rgba(0,0,0,.04)',
            }}
          >
            <div
              role="button"
              tabIndex={0}
              onClick={() => setOpen(isO ? null : cr.id)}
              onKeyDown={(e) => e.key === 'Enter' && setOpen(isO ? null : cr.id)}
              style={{
                padding: '12px 14px',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 18 }}>{cr.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, color: TX, fontSize: 13 }}>
                    {cr.id}. {cr.name}
                  </div>
                  <Badge l={cr.pri} c={cr.col} sm />
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontWeight: 900, fontSize: 17, color: col }}>
                  {s}
                  <span style={{ fontSize: 10, color: GR }}>/{cmx}</span>
                </span>
                <span style={{ color: GR, fontSize: 11 }}>{isO ? '▲' : '▼'}</span>
              </div>
            </div>
            <Bar v={s} max={cmx} col={col} />
            {isO && (
              <div style={{ padding: '12px 14px', borderTop: `1px solid ${LG}`, background: CR }}>
                {cr.q.map((q, i) => {
                  const key = `${cr.id}-${i}`;
                  const val = c.answers?.[key];
                  const rem = c.remarks?.[key] || '';
                  return (
                    <div
                      key={key}
                      style={{
                        background: W,
                        borderRadius: 8,
                        padding: '11px 13px',
                        marginBottom: 10,
                        border: `1px solid ${val === true ? '#16a34a44' : val === false ? '#dc262633' : LG}`,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          gap: 10,
                          marginBottom: 8,
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ fontSize: 13, color: TX, lineHeight: 1.5, flex: 1 }}>
                          <span style={{ color: R, fontWeight: 800, marginRight: 5 }}>{q.p}pts</span>
                          {q.t}
                        </div>
                        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                          {[
                            { v: true, l: 'YES', c: '#16a34a' },
                            { v: false, l: 'NO', c: '#dc2626' },
                            { v: null, l: '?', c: GR },
                          ].map((o) => (
                            <button
                              key={String(o.v)}
                              type="button"
                              onClick={() => setA(key, o.v)}
                              style={{
                                padding: '4px 10px',
                                borderRadius: 5,
                                border: 'none',
                                cursor: 'pointer',
                                fontSize: 11,
                                fontWeight: 800,
                                background: val === o.v ? o.c : BG,
                                color: val === o.v ? W : GR,
                              }}
                            >
                              {o.l}
                            </button>
                          ))}
                        </div>
                      </div>
                      <textarea
                        value={rem}
                        onChange={(e) => setR(key, e.target.value)}
                        placeholder="Remarks / evidence..."
                        style={{
                          ...inp,
                          minHeight: 40,
                          fontSize: 12,
                          background: BG,
                          border: `1px solid ${LG}`,
                          marginBottom: 0,
                        }}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function RedFlagsForm({ c, onChange }) {
  const sf = (id) => {
    const key = String(id);
    onChange({
      ...c,
      flags: { ...c.flags, [key]: !flagOn(c.flags, id) },
    });
  };
  const fc = Object.values(c.flags || {}).filter(Boolean).length;
  const instant = hi(c.flags);

  return (
    <div>
      {fc > 0 && (
        <div
          style={{
            background: instant ? '#fef2f2' : '#fffbeb',
            border: `1px solid ${instant ? '#dc2626' : '#ca8a04'}`,
            borderRadius: 8,
            padding: 12,
            marginBottom: 12,
          }}
        >
          <div style={{ fontWeight: 800, color: instant ? '#dc2626' : '#ca8a04', fontSize: 13 }}>
            {instant ? '🚫 INSTANT DISQUALIFY — score irrelevant' : `⚠️ ${fc} Red Flag(s)`}
          </div>
        </div>
      )}
      {[
        { s: 'instant', l: '🚫 INSTANT DISQUALIFY', c: '#dc2626' },
        { s: 'high', l: '⚠️ HIGH RISK', c: '#ca8a04' },
        { s: 'review', l: '🔍 REVIEW', c: '#2563eb' },
      ].map((tier) => (
        <div key={tier.s} style={{ marginBottom: 16 }}>
          <div
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: tier.c,
              textTransform: 'uppercase',
              letterSpacing: 1,
              marginBottom: 8,
            }}
          >
            {tier.l}
          </div>
          {FLAGS.filter((f) => f.s === tier.s).map((f) => (
            <div
              key={f.id}
              role="button"
              tabIndex={0}
              onClick={() => sf(f.id)}
              onKeyDown={(e) => e.key === 'Enter' && sf(f.id)}
              style={{
                display: 'flex',
                gap: 10,
                alignItems: 'center',
                padding: '10px 13px',
                marginBottom: 6,
                background: flagOn(c.flags, f.id) ? `${tier.c}0a` : W,
                border: `1px solid ${flagOn(c.flags, f.id) ? tier.c : LG}`,
                borderRadius: 8,
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: 4,
                  border: `2px solid ${flagOn(c.flags, f.id) ? tier.c : GR}`,
                  background: flagOn(c.flags, f.id) ? tier.c : 'transparent',
                  flexShrink: 0,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {flagOn(c.flags, f.id) && (
                  <span style={{ color: W, fontSize: 11, fontWeight: 900 }}>✓</span>
                )}
              </div>
              <span style={{ fontSize: 12, color: flagOn(c.flags, f.id) ? tier.c : TX }}>{f.t}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function Dashboard({ candidates, crit }) {
  const scored = candidates.map((c) => ({
    ...c,
    score: sc(c.answers, crit),
    dec: gd(sc(c.answers, crit), c.flags),
  }));
  const total = scored.length;

  if (!total) {
    return (
      <div style={{ textAlign: 'center', padding: 50, color: GR }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>📊</div>
        <div style={{ fontSize: 16, fontWeight: 700, color: TX }}>No Data Yet</div>
        <div style={{ fontSize: 13 }}>Add candidates to see analytics.</div>
      </div>
    );
  }

  const avg = Math.round(scored.reduce((s, c) => s + c.score, 0) / total);
  const appt = scored.filter((c) => c.dec.c === '#16a34a' || c.dec.c === '#ca8a04').length;
  const disq = scored.filter((c) => hi(c.flags)).length;

  return (
    <div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 8,
          marginBottom: 14,
        }}
      >
        {[
          { l: 'Total', v: total, c: R },
          { l: 'Avg Score', v: avg, c: avg >= 65 ? '#16a34a' : '#ca8a04' },
          { l: 'Appointable', v: appt, c: '#16a34a' },
          { l: 'Disqualified', v: disq, c: '#dc2626' },
        ].map((s) => (
          <div
            key={s.l}
            style={{
              background: W,
              borderRadius: 10,
              border: `1px solid ${LG}`,
              padding: 14,
              textAlign: 'center',
              boxShadow: '0 1px 3px rgba(0,0,0,.06)',
            }}
          >
            <div style={{ fontSize: 26, fontWeight: 900, color: s.c }}>{s.v}</div>
            <div style={{ fontSize: 10, color: GR, marginTop: 2 }}>{s.l}</div>
          </div>
        ))}
      </div>

      <div
        style={{
          background: W,
          borderRadius: 12,
          border: `1px solid ${LG}`,
          padding: 16,
          marginBottom: 14,
          boxShadow: '0 1px 3px rgba(0,0,0,.06)',
        }}
      >
        <div style={{ fontWeight: 800, color: R, fontSize: 14, marginBottom: 12 }}>📊 Decision Breakdown</div>
        {[...DECS, { l: 'DISQUALIFIED', c: '#dc2626' }].map((d) => {
          const count = scored.filter((c) => (c.dec.l || c.dec.sh) === d.l).length;
          return (
            <div
              key={d.l}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                marginBottom: 10,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ width: 140, fontSize: 11, fontWeight: 700, color: d.c, flexShrink: 0 }}>{d.l}</div>
              <div style={{ flex: 1, minWidth: 100 }}>
                <Bar v={count} max={total} col={d.c} h={10} />
              </div>
              <div style={{ fontWeight: 900, fontSize: 16, color: d.c, width: 30, textAlign: 'right' }}>{count}</div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          background: W,
          borderRadius: 12,
          border: `1px solid ${LG}`,
          padding: 16,
          marginBottom: 14,
          boxShadow: '0 1px 3px rgba(0,0,0,.06)',
        }}
      >
        <div style={{ fontWeight: 800, color: R, fontSize: 14, marginBottom: 12 }}>🏆 Top Candidates</div>
        {[...scored]
          .sort((a, b) => b.score - a.score)
          .slice(0, 5)
          .map((c, i) => (
            <div
              key={c.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 0',
                borderBottom: i < 4 ? `1px solid ${LG}` : 'none',
              }}
            >
              <div
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  background: BG,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 11,
                  fontWeight: 800,
                  color: GR,
                }}
              >
                {i + 1}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 700, color: TX, fontSize: 13 }}>{c.name || 'Unnamed'}</div>
                <div style={{ fontSize: 11, color: GR }}>
                  {c.constituency || '—'} · {c.caste || '—'}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 900, fontSize: 18, color: c.dec.c }}>{c.score}</div>
                <Badge l={c.dec.sh} c={c.dec.c} sm />
              </div>
            </div>
          ))}
      </div>

      <div
        style={{
          background: W,
          borderRadius: 12,
          border: `1px solid ${LG}`,
          padding: 16,
          boxShadow: '0 1px 3px rgba(0,0,0,.06)',
        }}
      >
        <div style={{ fontWeight: 800, color: R, fontSize: 14, marginBottom: 12 }}>📈 Average by Criterion</div>
        {crit.map((cr) => {
          const cmx = cr.q.reduce((s, q) => s + q.p, 0);
          const avg2 =
            scored.reduce(
              (s, c) => s + cr.q.reduce((cs, q, i) => cs + (c.answers?.[`${cr.id}-${i}`] === true ? q.p : 0), 0),
              0
            ) / total;
          const p = avg2 / cmx;
          const col = p >= 0.8 ? '#16a34a' : p >= 0.5 ? '#ca8a04' : '#dc2626';
          return (
            <div key={cr.id} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <span style={{ fontSize: 14 }}>{cr.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, color: TX, fontWeight: 600, marginBottom: 3 }}>{cr.name}</div>
                <Bar v={avg2} max={cmx} col={col} />
              </div>
              <div style={{ fontWeight: 800, fontSize: 12, color: col, width: 50, textAlign: 'right' }}>
                {avg2.toFixed(1)}/{cmx}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CompareView({ candidates, crit }) {
  const scored = candidates.map((c) => ({
    ...c,
    score: sc(c.answers, crit),
    dec: gd(sc(c.answers, crit), c.flags),
  }));

  if (!scored.length) {
    return (
      <div style={{ textAlign: 'center', padding: 40, color: GR }}>No candidates to compare.</div>
    );
  }

  const sorted = [...scored].sort((a, b) => b.score - a.score);

  return (
    <div
      style={{
        background: W,
        borderRadius: 12,
        border: `1px solid ${LG}`,
        padding: 16,
        boxShadow: '0 1px 3px rgba(0,0,0,.06)',
      }}
    >
      <div style={{ fontWeight: 800, color: R, fontSize: 14, marginBottom: 12 }}>⚖️ All Candidates Ranked</div>
      {sorted.map((c, i) => (
        <div
          key={c.id}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 0',
            borderBottom: `1px solid ${LG}`,
            flexWrap: 'wrap',
          }}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: '50%',
              background: i < 3 ? R : BG,
              color: i < 3 ? W : GR,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            {i + 1}
          </div>
          <div style={{ flex: 1, minWidth: 160 }}>
            <div style={{ fontWeight: 700, fontSize: 13 }}>{c.name || 'Unnamed'}</div>
            <div style={{ fontSize: 11, color: GR }}>
              {c.post || '—'} · {c.constituency || '—'} · {c.district || '—'} · {c.caste || '—'}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 900, fontSize: 20, color: c.dec.c }}>{c.score}</div>
            <Badge l={c.dec.sh} c={c.dec.c} sm />
          </div>
        </div>
      ))}
    </div>
  );
}

function SubmitView({ candidates, crit, sub, setSub }) {
  return (
    <div>
      <div
        style={{
          background: W,
          borderRadius: 12,
          border: `1px solid ${LG}`,
          padding: 16,
          marginBottom: 14,
          boxShadow: '0 1px 3px rgba(0,0,0,.06)',
        }}
      >
        <div style={{ fontWeight: 800, color: R, fontSize: 14, marginBottom: 12 }}>Your Details</div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: 10,
          }}
        >
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ fontSize: 11, color: GR, fontWeight: 700, display: 'block', marginBottom: 4 }}>
              YOUR NAME
            </label>
            <input
              style={{ ...inp, marginBottom: 0 }}
              value={sub.name}
              onChange={(e) => setSub({ ...sub, name: e.target.value })}
              placeholder="Interviewing officer"
            />
          </div>
          <div>
            <label style={{ fontSize: 11, color: GR, fontWeight: 700, display: 'block', marginBottom: 4 }}>
              DESIGNATION
            </label>
            <input
              style={{ ...inp, marginBottom: 0 }}
              value={sub.designation}
              onChange={(e) => setSub({ ...sub, designation: e.target.value })}
              placeholder="e.g. District President"
            />
          </div>
          <div>
            <label style={{ fontSize: 11, color: GR, fontWeight: 700, display: 'block', marginBottom: 4 }}>
              CONTACT
            </label>
            <input
              style={{ ...inp, marginBottom: 0 }}
              value={sub.contact}
              onChange={(e) => setSub({ ...sub, contact: e.target.value })}
              placeholder="WhatsApp number"
            />
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ fontSize: 11, color: GR, fontWeight: 700, display: 'block', marginBottom: 4 }}>
              FIELD NOTES
            </label>
            <textarea
              style={{ ...inp, minHeight: 80, marginBottom: 0 }}
              value={sub.notes}
              onChange={(e) => setSub({ ...sub, notes: e.target.value })}
              placeholder="Overall observations..."
            />
          </div>
        </div>
      </div>

      <div
        style={{
          background: W,
          borderRadius: 12,
          border: `1px solid ${LG}`,
          padding: 16,
          boxShadow: '0 1px 3px rgba(0,0,0,.06)',
        }}
      >
        <div style={{ fontWeight: 800, color: R, fontSize: 14, marginBottom: 12 }}>
          Report Summary — {candidates.length} Candidate{candidates.length !== 1 ? 's' : ''}
        </div>
        {[...candidates]
          .sort((a, b) => sc(b.answers, crit) - sc(a.answers, crit))
          .map((c, i) => {
            const score = sc(c.answers, crit);
            const d = gd(score, c.flags);
            return (
              <div
                key={c.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '9px 0',
                  borderBottom: `1px solid ${LG}`,
                  flexWrap: 'wrap',
                }}
              >
                <div
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: BG,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 11,
                    fontWeight: 800,
                    color: GR,
                  }}
                >
                  {i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{c.name || 'Unnamed'}</div>
                  <div style={{ fontSize: 10, color: GR }}>
                    {c.post || '—'} · {c.caste || '—'} · {c.constituency || '—'}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 900, fontSize: 17, color: d.c }}>{score}</div>
                  <Badge l={d.sh} c={d.c} sm />
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

function ReportTab({ c, crit }) {
  const score = sc(c.answers, crit);
  const d = gd(score, c.flags);
  const mx = maxScore(crit);
  const flagged = FLAGS.filter((f) => flagOn(c.flags, f.id));
  const instant = hi(c.flags);
  const high = hc(c.flags);

  return (
    <div>
      <div
        style={{
          background: W,
          borderRadius: 12,
          border: `2px solid ${d.c}44`,
          padding: 18,
          marginBottom: 12,
          boxShadow: '0 2px 8px rgba(0,0,0,.08)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div style={{ flex: 1 }}>
            <div
              style={{
                fontSize: 10,
                color: GR,
                textTransform: 'uppercase',
                letterSpacing: 1,
                marginBottom: 4,
              }}
            >
              ASSESSMENT REPORT
            </div>
            <div style={{ fontSize: 20, fontWeight: 900, color: TX }}>{c.name || 'Unnamed'}</div>
            <div style={{ fontSize: 12, color: GR }}>
              {c.post || '—'} · {c.constituency || '—'} · {c.district || '—'}
            </div>
          </div>
          <Ring score={score} flags={c.flags} max={mx} size={78} />
        </div>

        {(instant || high >= 2) && (
          <div
            style={{
              background: '#fef2f2',
              border: '1px solid #dc2626',
              borderRadius: 8,
              padding: 10,
              marginBottom: 12,
            }}
          >
            <div style={{ fontWeight: 800, color: '#dc2626', fontSize: 13 }}>🚫 RED FLAG OVERRIDE</div>
            <div style={{ fontSize: 12, color: '#991b1b' }}>
              {instant
                ? 'Instant disqualify flag — do not appoint.'
                : 'Multiple high risk flags — decision reduced.'}
            </div>
          </div>
        )}

        <div
          style={{
            background: `${d.c}08`,
            borderRadius: 8,
            padding: 12,
            border: `1px solid ${d.c}22`,
          }}
        >
          <div style={{ fontWeight: 900, color: d.c, fontSize: 15, marginBottom: 6 }}>{d.l || d.sh}</div>
          {ACTION_STEPS.find((x) => score >= x.min)?.steps.map((s, i) => (
            <div
              key={s}
              style={{ display: 'flex', gap: 8, marginBottom: 4, fontSize: 12, color: TX }}
            >
              <span style={{ color: d.c, fontWeight: 800 }}>{i + 1}.</span>
              <span>{s}</span>
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          background: W,
          borderRadius: 12,
          border: `1px solid ${LG}`,
          padding: 16,
          marginBottom: 12,
        }}
      >
        <div style={{ fontWeight: 800, color: R, fontSize: 14, marginBottom: 10 }}>Score Breakdown</div>
        {crit.map((cr) => {
          const s = cr.q.reduce((sum, q, i) => sum + (c.answers?.[`${cr.id}-${i}`] === true ? q.p : 0), 0);
          const cmx = cr.q.reduce((sum, q) => sum + q.p, 0);
          const p = s / cmx;
          const col = p >= 0.8 ? '#16a34a' : p >= 0.5 ? '#ca8a04' : '#dc2626';
          return (
            <div
              key={cr.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 8,
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: 14 }}>{cr.icon}</span>
              <div style={{ flex: 1, minWidth: 120 }}>
                <div style={{ fontSize: 12, color: TX, fontWeight: 600, marginBottom: 3 }}>{cr.name}</div>
                <Bar v={s} max={cmx} col={col} />
              </div>
              <div style={{ fontWeight: 900, fontSize: 14, color: col, width: 48, textAlign: 'right' }}>
                {s}/{cmx}
              </div>
              <Badge l={p >= 0.8 ? 'Strong' : p >= 0.5 ? 'Moderate' : 'Weak'} c={col} sm />
            </div>
          );
        })}
        <div
          style={{
            borderTop: `1px solid ${LG}`,
            marginTop: 8,
            paddingTop: 8,
            display: 'flex',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ fontWeight: 800, color: R }}>TOTAL</span>
          <span style={{ fontWeight: 900, fontSize: 20, color: d.c }}>
            {score}/{mx}
          </span>
        </div>
      </div>

      {flagged.length > 0 && (
        <div
          style={{
            background: W,
            borderRadius: 12,
            border: '1px solid #dc262633',
            padding: 16,
          }}
        >
          <div style={{ fontWeight: 800, color: '#dc2626', fontSize: 14, marginBottom: 8 }}>
            🚩 Red Flags ({flagged.length})
          </div>
          {flagged.map((f) => {
            const sv = {
              instant: { c: '#dc2626', l: 'INSTANT' },
              high: { c: '#ca8a04', l: 'HIGH' },
              review: { c: '#2563eb', l: 'REVIEW' },
            }[f.s];
            return (
              <div
                key={f.id}
                style={{
                  fontSize: 12,
                  color: sv.c,
                  padding: '5px 0',
                  borderBottom: `1px solid ${LG}`,
                }}
              >
                <b>{sv.l}:</b> {f.t}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function QuestionEditor({ criteria, onChange }) {
  const upQ = (cId, qi, field, val) =>
    onChange(
      criteria.map((c) =>
        c.id !== cId
          ? c
          : {
              ...c,
              q: c.q.map((q, i) =>
                i !== qi ? q : { ...q, [field]: field === 'p' ? Math.max(1, parseInt(val, 10) || 1) : val }
              ),
            }
      )
    );

  const addQ = (cId) =>
    onChange(
      criteria.map((c) => (c.id !== cId ? c : { ...c, q: [...c.q, { t: 'New question', p: 2 }] }))
    );

  const rmQ = (cId, qi) => {
    if (!confirm('Remove?')) return;
    onChange(
      criteria.map((c) => (c.id !== cId ? c : { ...c, q: c.q.filter((_, i) => i !== qi) }))
    );
  };

  const upN = (cId, val) =>
    onChange(criteria.map((c) => (c.id !== cId ? c : { ...c, name: val })));

  const total = criteria.reduce((t, c) => t + c.q.reduce((s, q) => s + q.p, 0), 0);

  return (
    <div>
      <div
        style={{
          background: W,
          borderRadius: 12,
          border: `1px solid ${LG}`,
          padding: 16,
          marginBottom: 14,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          boxShadow: '0 1px 3px rgba(0,0,0,.06)',
        }}
      >
        <div>
          <div style={{ fontWeight: 800, color: TX, fontSize: 14 }}>Criteria & Question Editor</div>
          <div style={{ fontSize: 12, color: GR, marginTop: 2 }}>Edit questions, adjust marks, add/remove</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 24, fontWeight: 900, color: R }}>{total}</div>
          <div style={{ fontSize: 11, color: GR }}>Total Marks</div>
        </div>
      </div>
      {criteria.map((cr) => (
        <div
          key={cr.id}
          style={{
            background: W,
            borderRadius: 12,
            border: `1px solid ${cr.col}44`,
            marginBottom: 12,
            overflow: 'hidden',
            boxShadow: '0 1px 3px rgba(0,0,0,.06)',
          }}
        >
          <div
            style={{
              padding: '12px 14px',
              background: `${cr.col}0a`,
              borderBottom: `1px solid ${cr.col}33`,
              display: 'flex',
              gap: 10,
              alignItems: 'center',
            }}
          >
            <span style={{ fontSize: 20 }}>{cr.icon}</span>
            <input
              value={cr.name}
              onChange={(e) => upN(cr.id, e.target.value)}
              style={{ ...inp, fontWeight: 800, fontSize: 14, flex: 1, padding: '6px 10px', marginBottom: 0 }}
            />
            <div style={{ fontSize: 12, fontWeight: 800, color: cr.col, flexShrink: 0 }}>
              {cr.q.reduce((s, q) => s + q.p, 0)} pts
            </div>
          </div>
          <div style={{ padding: '10px 14px' }}>
            {cr.q.map((q, i) => (
              <div
                key={i}
                style={{
                  background: BG,
                  borderRadius: 8,
                  padding: '10px 12px',
                  marginBottom: 8,
                  border: `1px solid ${LG}`,
                }}
              >
                <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8 }}>
                  <span style={{ color: GR, fontSize: 12, fontWeight: 700, marginTop: 8 }}>{i + 1}.</span>
                  <textarea
                    value={q.t}
                    onChange={(e) => upQ(cr.id, i, 't', e.target.value)}
                    style={{ ...inp, minHeight: 42, resize: 'vertical', fontSize: 12, flex: 1, marginBottom: 0 }}
                  />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span style={{ fontSize: 11, color: GR }}>Marks:</span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={q.p}
                    onChange={(e) => upQ(cr.id, i, 'p', e.target.value)}
                    style={{
                      ...inp,
                      width: 70,
                      textAlign: 'center',
                      fontWeight: 900,
                      color: R,
                      fontSize: 15,
                      marginBottom: 0,
                    }}
                  />
                  <span style={{ fontSize: 11, color: GR }}>points</span>
                  <button
                    type="button"
                    onClick={() => rmQ(cr.id, i)}
                    style={{
                      marginLeft: 'auto',
                      background: 'transparent',
                      border: '1px solid #dc262633',
                      borderRadius: 6,
                      padding: '3px 9px',
                      color: '#dc2626',
                      fontSize: 11,
                      cursor: 'pointer',
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => addQ(cr.id)}
              style={{
                width: '100%',
                background: 'transparent',
                border: `2px dashed ${cr.col}55`,
                borderRadius: 8,
                padding: 8,
                color: cr.col,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              + Add Question to {cr.name}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

function LoginScreen({ onAuthed }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function handle() {
    setErr('');
    if (!email || !password) {
      setErr('Enter email and password');
      return;
    }
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
      setErr('Supabase not configured. Check .env.local and restart npm run dev.');
      return;
    }
    setBusy(true);
    const supabase = getSupabase();

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setErr(error.message);
          return;
        }
      } else {
        if (!name || !phone) {
          setErr('Name and phone are required');
          return;
        }
        const adminCode = code.trim();
        const expected =
          process.env.NEXT_PUBLIC_ADMIN_CODE || 'JSP@ADMIN2024';
        if (adminCode !== expected) {
          setErr('Invalid admin code. Contact party leadership.');
          return;
        }
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fullName: name,
            phone,
            email,
            password,
            adminCode,
          }),
        });
        const body = await res.json();
        if (!res.ok) {
          setErr(body.error || 'Signup failed');
          return;
        }
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setErr(error.message || 'Account created. Try logging in.');
          return;
        }
      }

      const result = await onAuthed();
      if (!result?.ok) {
        setErr(result?.error || 'Could not load admin session.');
      }
    } catch (e) {
      setErr(e.message || 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: `linear-gradient(135deg,${R},${DR})`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        fontFamily: 'system-ui',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 400,
          background: W,
          borderRadius: 16,
          padding: 32,
          boxShadow: '0 20px 60px rgba(0,0,0,.3)',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div
            style={{
              width: 72,
              height: 72,
              background: R,
              borderRadius: '50%',
              margin: '0 auto 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 36,
              boxShadow: `0 4px 12px ${R}55`,
            }}
          >
            🚩
          </div>
          <h1 style={{ color: R, margin: 0, fontSize: 24, fontWeight: 900 }}>JanaSena Party</h1>
          <div style={{ color: GR, fontSize: 12, marginTop: 4 }}>Admin Screening Portal</div>
          <div style={{ color: GR, fontSize: 11, marginTop: 2 }}>Member to Leader Framework</div>
        </div>

        <div
          style={{
            display: 'flex',
            background: CR,
            borderRadius: 10,
            padding: 4,
            marginBottom: 16,
            gap: 4,
          }}
        >
          {['login', 'signup'].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setMode(m);
                setErr('');
              }}
              style={{
                flex: 1,
                padding: 8,
                border: 'none',
                borderRadius: 8,
                background: mode === m ? R : 'transparent',
                color: mode === m ? W : GR,
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              {m === 'login' ? 'Login' : 'Register'}
            </button>
          ))}
        </div>

        {err && (
          <div
            style={{
              background: '#fee2e2',
              border: '1px solid #fca5a5',
              color: '#991b1b',
              padding: 10,
              borderRadius: 8,
              marginBottom: 14,
              fontSize: 13,
            }}
          >
            ⚠️ {err}
          </div>
        )}

        {mode === 'signup' && (
          <>
            <input placeholder="Full name" value={name} onChange={(e) => setName(e.target.value)} style={inp} />
            <input placeholder="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} style={inp} />
            <input
              placeholder="Admin access code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              style={inp}
            />
          </>
        )}

        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={inp}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handle()}
          style={{ ...inp, marginBottom: 16 }}
        />

        <button
          type="button"
          onClick={handle}
          disabled={busy || !email || !password}
          style={{
            width: '100%',
            padding: 14,
            background: busy || !email || !password ? GR : R,
            color: W,
            border: 'none',
            borderRadius: 10,
            fontWeight: 800,
            fontSize: 15,
            cursor: busy || !email || !password ? 'not-allowed' : 'pointer',
          }}
        >
          {busy ? 'Please wait...' : mode === 'login' ? '🔐 Login' : 'Create admin account'}
        </button>
        <div style={{ textAlign: 'center', marginTop: 16, color: GR, fontSize: 11 }}>
          Authorized personnel only · Confidential
        </div>
      </div>
    </div>
  );
}

async function persistCandidate(c, crit) {
  const supabase = getSupabase();
  const score = sc(c.answers, crit);
  const decision = gd(score, c.flags).l;
  const flags = normalizeFlags(c.flags);

  const { error: profileError } = await supabase
    .from('profiles')
    .update({
      full_name: c.name || null,
      district: c.district || null,
      constituency: c.constituency || null,
      mandal: c.mandal || null,
      town: c.town || null,
      village: c.village || null,
      caste: c.caste || null,
      post_aspiring: c.post || null,
      phone: c.phone || null,
      address: c.address || null,
      notes: c.notes || null,
    })
    .eq('id', c.id);

  if (profileError) throw new Error(profileError.message);

  const { data: existing } = await supabase
    .from('assessments')
    .select('id')
    .eq('candidate_id', c.id)
    .maybeSingle();

  const payload = {
    candidate_id: c.id,
    answers: c.answers,
    remarks: c.remarks,
    flags,
    score,
    decision,
    status: 'draft',
  };

  const { error: assessError } = existing?.id
    ? await supabase.from('assessments').update(payload).eq('id', existing.id)
    : await supabase.from('assessments').insert(payload);

  if (assessError) throw new Error(assessError.message);
}

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [authed, setAuthed] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [crit, setCrit] = useState(CRITERIA);
  const [sub, setSub] = useState(emptySubmitter());
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [view, setView] = useState('dashboard');
  const [activeId, setActiveId] = useState(null);
  const [tab, setTab] = useState('profile');

  const accessToken = useRef(null);
  const skipCandSave = useRef(true);
  const skipSubSave = useRef(true);
  const skipCritSave = useRef(true);
  const candTimer = useRef(null);
  const subTimer = useRef(null);
  const critTimer = useRef(null);

  const loadAll = useCallback(async () => {
    const supabase = getSupabase();
    try {
      if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
        setAuthed(false);
        return { ok: false, error: 'Missing Supabase env vars. Restart npm run dev after editing .env.local.' };
      }

      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) {
        setAuthed(false);
        return { ok: false, error: sessionError.message };
      }

      if (!session) {
        setAuthed(false);
        return { ok: false };
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .single();

      if (profileError) {
        await supabase.auth.signOut();
        setAuthed(false);
        return {
          ok: false,
          error: `Profile error: ${profileError.message}. Register as admin first.`,
        };
      }

      if (profile?.role !== 'admin') {
        await supabase.auth.signOut();
        setAuthed(false);
        return {
          ok: false,
          error: 'This account is not authorized for admin access. Register with admin code JSP@ADMIN2024.',
        };
      }

      accessToken.current = session.access_token;

      const [{ data: profiles }, { data: assessments }, { data: quizRow }] = await Promise.all([
        supabase.from('profiles').select('*').eq('role', 'candidate').order('created_at', { ascending: false }),
        supabase.from('assessments').select('*'),
        supabase.from('quiz_config').select('criteria').eq('id', 1).maybeSingle(),
      ]);

      const byCandidate = new Map((assessments || []).map((a) => [a.candidate_id, a]));
      const loadedCandidates = (profiles || []).map((p) =>
        toCandidate(p, byCandidate.get(p.id) || null)
      );

      const quizParsed = parseQuizConfig(quizRow?.criteria);

      skipCandSave.current = true;
      skipSubSave.current = true;
      skipCritSave.current = true;
      setCandidates(loadedCandidates);
      setCrit(quizParsed.criteria);
      setSub(quizParsed.submitter || emptySubmitter());
      setAuthed(true);
      setSaveError('');

      setTimeout(() => {
        skipCandSave.current = false;
        skipSubSave.current = false;
        skipCritSave.current = false;
      }, 100);

      return { ok: true };
    } catch (e) {
      setAuthed(false);
      return { ok: false, error: e.message || 'Failed to load data' };
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    const supabase = getSupabase();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' && session) {
        loadAll();
      }
      if (!session) {
        setAuthed(false);
        accessToken.current = null;
      }
    });
    return () => subscription.unsubscribe();
  }, [loadAll]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (!authed || !loaded || skipCandSave.current) return;
    if (candTimer.current) clearTimeout(candTimer.current);
    candTimer.current = setTimeout(async () => {
      try {
        for (const c of candidates) {
          await persistCandidate(c, crit);
        }
        setSaveError('');
        setSaved(true);
        setTimeout(() => setSaved(false), 1200);
      } catch (e) {
        setSaveError(e.message || 'Save failed');
      }
    }, 800);
    return () => {
      if (candTimer.current) clearTimeout(candTimer.current);
    };
  }, [candidates, crit, authed, loaded]);

  useEffect(() => {
    if (!authed || !loaded || skipSubSave.current) return;
    if (subTimer.current) clearTimeout(subTimer.current);
    subTimer.current = setTimeout(async () => {
      try {
        await saveQuizBundle(crit, sub);
        setSaveError('');
      } catch (e) {
        setSaveError(e.message || 'Could not save officer details');
      }
    }, 800);
    return () => {
      if (subTimer.current) clearTimeout(subTimer.current);
    };
  }, [sub, authed, loaded, crit]);

  useEffect(() => {
    if (!authed || !loaded || skipCritSave.current) return;
    if (critTimer.current) clearTimeout(critTimer.current);
    critTimer.current = setTimeout(async () => {
      try {
        await saveQuizBundle(crit, sub);
        setSaveError('');
        setSaved(true);
        setTimeout(() => setSaved(false), 1200);
      } catch (e) {
        setSaveError(e.message || 'Could not save criteria');
      }
    }, 800);
    return () => {
      if (critTimer.current) clearTimeout(critTimer.current);
    };
  }, [crit, authed, loaded, sub]);

  async function handleLogout() {
    const supabase = getSupabase();
    await supabase.auth.signOut();
    accessToken.current = null;
    setAuthed(false);
    setCandidates([]);
    setActiveId(null);
    setView('dashboard');
  }

  async function addCandidate() {
    if (!accessToken.current) return;
    const res = await fetch('/api/admin/candidates', {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken.current}` },
    });
    const body = await res.json();
    if (!res.ok) {
      alert(body.error || 'Could not create candidate');
      return;
    }
    const c = nc(body.id);
    setCandidates((p) => [c, ...p]);
    setActiveId(c.id);
    setView('assess');
    setTab('profile');
    try {
      await persistCandidate(c, crit);
    } catch (e) {
      alert(e.message || 'Candidate created but initial save failed');
    }
  }

  async function removeCandidate(id) {
    if (!accessToken.current) return;
    const res = await fetch(`/api/admin/candidates?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken.current}` },
    });
    const body = await res.json();
    if (!res.ok) {
      alert(body.error || 'Could not delete candidate');
      return;
    }
    setCandidates((p) => p.filter((c) => c.id !== id));
    if (activeId === id) {
      setActiveId(null);
      setView('candidates');
    }
  }

  function upd(u) {
    setCandidates((p) => p.map((c) => (c.id === u.id ? u : c)));
  }

  if (!loaded) {
    return (
      <div
        style={{
          minHeight: '100vh',
          background: BG,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: GR,
        }}
      >
        Loading...
      </div>
    );
  }

  if (!authed) {
    return <LoginScreen onAuthed={loadAll} />;
  }

  const active = candidates.find((c) => c.id === activeId) || null;
  const TABS = [
    { id: 'profile', l: '👤 Profile' },
    { id: 'score', l: '📋 Scorecard' },
    { id: 'flags', l: '🚩 Red Flags' },
    { id: 'report', l: '📊 Report' },
  ];

  return (
    <div style={{ background: BG, minHeight: '100vh', color: TX, fontFamily: 'system-ui,sans-serif' }}>
      <style>{CSS}</style>
      <Header
        view={view}
        setView={setView}
        count={candidates.length}
        active={active}
        setActive={setActiveId}
        onLogout={handleLogout}
      />

      <div style={{ padding: 12, maxWidth: 820, margin: '0 auto' }}>
        {saveError && (
          <div
            style={{
              background: '#fee2e2',
              border: '1px solid #fca5a5',
              color: '#991b1b',
              padding: 10,
              borderRadius: 8,
              marginBottom: 12,
              fontSize: 13,
            }}
          >
            ⚠️ {saveError}
          </div>
        )}

        {view === 'dashboard' && <Dashboard candidates={candidates} crit={crit} />}

        {view === 'candidates' && (
          <div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ fontWeight: 800, color: TX, fontSize: 16 }}>All Candidates</div>
              <Btn onClick={addCandidate}>+ Add Candidate</Btn>
            </div>
            {!candidates.length ? (
              <div style={{ textAlign: 'center', padding: 50, color: GR }}>
                <div style={{ fontSize: 40, marginBottom: 10 }}>👥</div>
                <div style={{ fontWeight: 700, color: TX, marginBottom: 10 }}>No candidates yet</div>
                <Btn onClick={addCandidate}>+ Add First Candidate</Btn>
              </div>
            ) : (
              <>
                {candidates.map((c) => (
                  <CandidateCard
                    key={c.id}
                    c={c}
                    crit={crit}
                    onEdit={() => {
                      setActiveId(c.id);
                      setView('assess');
                      setTab('profile');
                    }}
                    onDelete={removeCandidate}
                  />
                ))}
                <button
                  type="button"
                  onClick={addCandidate}
                  style={{
                    width: '100%',
                    background: 'transparent',
                    border: `2px dashed ${R}44`,
                    borderRadius: 10,
                    padding: 12,
                    color: R,
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: 'pointer',
                    marginTop: 4,
                  }}
                >
                  + Add Another
                </button>
              </>
            )}
          </div>
        )}

        {view === 'assess' && active && (
          <div>
            <div
              style={{
                background: W,
                borderRadius: 10,
                padding: '10px 13px',
                marginBottom: 12,
                display: 'flex',
                gap: 8,
                alignItems: 'center',
                border: `1px solid ${LG}`,
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={() => setView('candidates')}
                style={{
                  background: BG,
                  border: `1px solid ${LG}`,
                  borderRadius: 7,
                  padding: '6px 11px',
                  color: GR,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ← Back
              </button>
              <div
                style={{
                  fontWeight: 800,
                  color: TX,
                  fontSize: 14,
                  flex: 1,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {active.name || 'Unnamed'}
              </div>
              {saved && (
                <span style={{ fontSize: 10, color: '#16a34a', fontWeight: 700 }}>✓ Saved</span>
              )}
            </div>
            <div
              style={{
                display: 'flex',
                gap: 4,
                marginBottom: 12,
                background: W,
                borderRadius: 8,
                padding: 4,
                border: `1px solid ${LG}`,
                overflowX: 'auto',
              }}
            >
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  style={{
                    flex: 1,
                    minWidth: 88,
                    padding: '8px 4px',
                    border: 'none',
                    borderRadius: 6,
                    background: tab === t.id ? R : 'transparent',
                    color: tab === t.id ? W : GR,
                    fontWeight: tab === t.id ? 700 : 400,
                    fontSize: 11,
                    cursor: 'pointer',
                  }}
                >
                  {t.l}
                </button>
              ))}
            </div>

            {tab === 'profile' && (
              <div
                style={{
                  background: W,
                  borderRadius: 12,
                  border: `1px solid ${LG}`,
                  padding: 16,
                  boxShadow: '0 1px 3px rgba(0,0,0,.06)',
                }}
              >
                <ProfileForm c={active} onChange={upd} onNext={() => setTab('score')} />
              </div>
            )}
            {tab === 'score' && <ScorecardForm c={active} crit={crit} onChange={upd} />}
            {tab === 'flags' && (
              <div
                style={{
                  background: W,
                  borderRadius: 12,
                  border: `1px solid ${LG}`,
                  padding: 16,
                  boxShadow: '0 1px 3px rgba(0,0,0,.06)',
                }}
              >
                <RedFlagsForm c={active} onChange={upd} />
              </div>
            )}
            {tab === 'report' && <ReportTab c={active} crit={crit} />}
          </div>
        )}

        {view === 'assess' && !active && (
          <div style={{ textAlign: 'center', padding: 40, color: GR }}>
            No candidate selected. <Btn onClick={() => setView('candidates')}>Go to Candidates</Btn>
          </div>
        )}

        {view === 'compare' && <CompareView candidates={candidates} crit={crit} />}

        {view === 'editor' && (
          <div>
            <QuestionEditor criteria={crit} onChange={setCrit} />
            <button
              type="button"
              onClick={() => {
                if (confirm('Reset all questions to default?')) setCrit(CRITERIA);
              }}
              style={{
                width: '100%',
                background: 'transparent',
                border: '1px solid #dc262633',
                borderRadius: 9,
                padding: 10,
                color: '#dc2626',
                fontWeight: 700,
                fontSize: 12,
                cursor: 'pointer',
                marginTop: 8,
              }}
            >
              Reset All Questions to Default
            </button>
          </div>
        )}

        {view === 'submit' && (
          <SubmitView candidates={candidates} crit={crit} sub={sub} setSub={setSub} />
        )}
      </div>

      <div
        style={{
          textAlign: 'center',
          padding: 10,
          color: GR,
          fontSize: 10,
          borderTop: `1px solid ${LG}`,
        }}
      >
        JanaSena Party · Member to Leader Framework · Jai Hind 🇮🇳
      </div>
    </div>
  );
}
