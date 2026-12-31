import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calculator,
  Check,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FolderPlus,
  Globe2,
  KeyRound,
  Lock,
  LogOut,
  Menu,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';

// ============================================================================
// Constants & Assets
// ============================================================================

const EMPLOYEE_PASSCODE = '1708';
const ADMIN_PASSKEY = '3110';
const PAYOUT_PER_CLIENT_INR = 5000;
const STORAGE_KEY = 'nexusvett_network_v2';

const IMG_WELCOME = '/src/assets/images/welcome_hero_network_1798698674993.jpg';
const IMG_PARTNERSHIP = '/src/assets/images/work_partnership_capture_1798698676314.jpg';
const IMG_WORLD_MAP = '/src/assets/images/regional_coverage_map_1798698676642.jpg';

const CSV_SOURCES = [
  {
    id: 'wb-venezuela',
    name: 'Venezuela',
    country: 'Venezuela',
    segment: 'Business Directory',
    summary: 'Real business outreach roster across Venezuelan industrial, commercial, medical, and service sectors.',
    sheetName: 'Venezuela Directory',
    url: '/assets/aistudio/Venezuela_Business_Directory_ce603f6e',
  },
  {
    id: 'wb-south-africa',
    name: 'South Africa',
    country: 'South Africa',
    segment: 'Business Outreach',
    summary: 'Real business outreach directory covering automotive, trades, logistics, hospitality, and retail across South Africa.',
    sheetName: 'South Africa Directory',
    url: '/assets/aistudio/South_Africa_Business_Outreach_Directory_27cbaef7',
  },
  {
    id: 'wb-perth',
    name: 'Perth',
    country: 'Australia (WA)',
    segment: 'Small Businesses',
    summary: 'Real Perth small business directory including trades, auto services, tech repair, cleaning, and local retailers.',
    sheetName: 'Perth Small Businesses',
    url: '/assets/aistudio/Perth_Small_Businesses_Directory_82c0bee3',
  },
];

// ============================================================================
// Types
// ============================================================================

type Role = 'public' | 'employee' | 'admin';
type TabId = 'work' | 'about' | 'more' | 'employee' | 'admin';

type Status1 =
  | 'Not Contacted'
  | 'Pending'
  | 'Contacted'
  | 'Call Scheduled'
  | 'Follow-up'
  | 'No Answer'
  | 'Not Interested'
  | 'Approved'
  | 'Completed';

type Status2 =
  | ''
  | 'Pending'
  | 'In Progress'
  | 'Qualified'
  | 'On Hold'
  | 'Completed'
  | 'Closed';

const STATUS1_OPTIONS: Status1[] = [
  'Not Contacted',
  'Pending',
  'Contacted',
  'Call Scheduled',
  'Follow-up',
  'No Answer',
  'Not Interested',
  'Approved',
  'Completed',
];

const STATUS2_OPTIONS: Status2[] = [
  '',
  'Pending',
  'In Progress',
  'Qualified',
  'On Hold',
  'Completed',
  'Closed',
];

const DEFAULT_OWNERS = [
  'Unassigned',
  'Arjun Mehta',
  'Priya Nair',
  'Rohan Kulkarni',
  'Sneha Iyer',
  'Vikram Rao',
];

const STATUS1_STYLE: Record<Status1, string> = {
  'Not Contacted': 'bg-slate-100 text-slate-700 border-slate-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  Contacted: 'bg-sky-50 text-sky-800 border-sky-200',
  'Call Scheduled': 'bg-indigo-50 text-indigo-800 border-indigo-200',
  'Follow-up': 'bg-amber-50 text-amber-900 border-amber-300',
  'No Answer': 'bg-orange-50 text-orange-800 border-orange-200',
  'Not Interested': 'bg-red-50 text-red-800 border-red-200',
  Approved: 'bg-blue-50 text-blue-800 border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

const STATUS2_STYLE: Record<string, string> = {
  '': 'bg-white text-slate-400 border-slate-200',
  Pending: 'bg-amber-50 text-amber-800 border-amber-200',
  'In Progress': 'bg-sky-50 text-sky-800 border-sky-200',
  Qualified: 'bg-blue-50 text-blue-800 border-blue-200',
  'On Hold': 'bg-slate-100 text-slate-700 border-slate-200',
  Completed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  Closed: 'bg-red-50 text-red-800 border-red-200',
};

interface ClientRow {
  id: string;
  businessName: string;
  contactNumber: string;
  website: string;
  status1: Status1;
  status2: Status2;
  owner: string;
  notes: string;
  updatedAt: string;
}

interface SheetTab {
  id: string;
  name: string;
  rows: ClientRow[];
}

interface Workbook {
  id: string;
  name: string;
  country: string;
  segment: string;
  summary: string;
  sheets: SheetTab[];
}

interface ChecklistItem {
  id: string;
  phase: string;
  title: string;
  detail: string;
  done: boolean;
}

interface ToastMessage {
  id: string;
  text: string;
  tone: 'neutral' | 'success' | 'error';
}

interface PersistedState {
  workbooks: Workbook[];
  checklist: ChecklistItem[];
}

// ============================================================================
// Helpers & CSV Utilities
// ============================================================================

const uid = () => Math.random().toString(36).slice(2, 10);
const todayISO = () => new Date().toISOString().slice(0, 10);

function isRowCompleted(r: ClientRow): boolean {
  return r.status1 === 'Completed' || r.status2 === 'Completed';
}

function isRowInProgress(r: ClientRow): boolean {
  if (isRowCompleted(r) || r.status1 === 'Approved' || r.status1 === 'Not Interested') {
    return false;
  }
  return ['Pending', 'Contacted', 'Call Scheduled', 'Follow-up', 'No Answer'].includes(r.status1);
}

function formatINR(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value);
}

function getSafeWebsiteHref(raw: string): string | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === 'not found' || lower === 'website' || lower === 'n/a' || lower === '-') {
    return null;
  }
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

function escapeCsvCell(val: string | number): string {
  const str = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function parseCsvText(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        if (row.some((c) => c.length > 0)) rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
  }
  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);
  return rows;
}

function normalizeStatus1(raw: string): { status1: Status1; noteFromStatus: string } {
  const cleaned = (raw || '').trim();
  const lower = cleaned.toLowerCase();
  if (!cleaned) return { status1: 'Not Contacted', noteFromStatus: '' };
  if (lower === 'not contacted') return { status1: 'Not Contacted', noteFromStatus: '' };
  if (lower === 'pending') return { status1: 'Pending', noteFromStatus: '' };
  if (lower === 'completed' || lower === 'done' || lower === 'paid') {
    return { status1: 'Completed', noteFromStatus: '' };
  }
  if (lower === 'approved' || lower === 'qualified') {
    return { status1: 'Approved', noteFromStatus: '' };
  }
  if (lower.includes('follow')) {
    return {
      status1: 'Follow-up',
      noteFromStatus: lower === 'follow-up' ? '' : cleaned,
    };
  }
  if (lower.includes('not intrest') || lower.includes('not interest') || lower.includes('declin') || lower.includes('reject')) {
    return {
      status1: 'Not Interested',
      noteFromStatus: lower === 'not interested' ? '' : cleaned,
    };
  }
  if (lower.includes("didn't pick") || lower.includes('no answer') || lower.includes('unanswered')) {
    return {
      status1: 'No Answer',
      noteFromStatus: lower === 'no answer' ? '' : cleaned,
    };
  }
  if (lower.includes('call') || lower.includes('schedul') || lower.includes('book')) {
    return {
      status1: 'Call Scheduled',
      noteFromStatus: lower === 'call scheduled' ? '' : cleaned,
    };
  }
  if (lower.includes('contact')) {
    return {
      status1: 'Contacted',
      noteFromStatus: lower === 'contacted' ? '' : cleaned,
    };
  }
  return { status1: 'Not Contacted', noteFromStatus: cleaned };
}

function normalizeStatus2(raw: string): Status2 {
  const lower = (raw || '').trim().toLowerCase();
  if (!lower) return '';
  if (lower === 'pending') return 'Pending';
  if (lower.includes('progress')) return 'In Progress';
  if (lower.includes('qualif') || lower.includes('approv')) return 'Qualified';
  if (lower.includes('hold')) return 'On Hold';
  if (lower.includes('complet') || lower.includes('done')) return 'Completed';
  if (lower.includes('clos')) return 'Closed';
  return 'Pending';
}

function rowsFromCsv(text: string): ClientRow[] {
  const matrix = parseCsvText(text);
  if (matrix.length < 2) return [];
  const headers = matrix[0].map((h) => h.toLowerCase().trim());

  const findIdx = (patterns: string[], exclude: number[] = []) =>
    headers.findIndex((h, idx) => !exclude.includes(idx) && patterns.some((p) => h.includes(p)));

  const iName = findIdx(['business name', 'company', 'business', 'client', 'organization', 'name']);
  const iContact = findIdx(['contact number', 'phone', 'contact', 'mobile', 'tel', 'whatsapp']);
  const iWebsite = findIdx(['website', 'url', 'domain', 'site']);
  const iStatus1 = findIdx(['status 1', 'status1', 'status', 'stage']);
  const iStatus2 = findIdx(['status 2', 'status2', 'secondary'], iStatus1 >= 0 ? [iStatus1] : []);
  const iOwner = findIdx(['owner', 'employee', 'rep', 'assigned']);
  const iNotes = findIdx(['note', 'comment', 'remark']);

  return matrix.slice(1).map((cols, index) => {
    const rawName = (iName >= 0 ? cols[iName] : cols[0]) || '';
    const rawContact = (iContact >= 0 ? cols[iContact] : cols[1]) || '';
    const rawWebsite = (iWebsite >= 0 ? cols[iWebsite] : cols[2]) || '';
    const rawS1 = (iStatus1 >= 0 ? cols[iStatus1] : cols[3]) || '';
    const rawS2 = (iStatus2 >= 0 ? cols[iStatus2] : cols[4]) || '';
    const rawOwner = iOwner >= 0 ? cols[iOwner] || 'Unassigned' : 'Unassigned';
    const rawNotes = iNotes >= 0 ? cols[iNotes] || '' : '';

    const parsedS1 = normalizeStatus1(rawS1);
    const combinedNotes = [rawNotes, parsedS1.noteFromStatus].filter(Boolean).join(' · ');

    return {
      id: `row-${index}-${uid()}`,
      businessName: rawName || 'Untitled Business',
      contactNumber: rawContact,
      website: rawWebsite,
      status1: parsedS1.status1,
      status2: normalizeStatus2(rawS2),
      owner: rawOwner || 'Unassigned',
      notes: combinedNotes,
      updatedAt: todayISO(),
    };
  });
}

function getWorkbookStats(wb: Workbook) {
  const allRows = wb.sheets.flatMap((s) => s.rows);
  const completed = allRows.filter(isRowCompleted).length;
  const approved = allRows.filter((r) => r.status1 === 'Approved' && !isRowCompleted(r)).length;
  const inProgress = allRows.filter(isRowInProgress).length;
  const withWebsite = allRows.filter((r) => getSafeWebsiteHref(r.website) !== null).length;
  const total = allRows.length;
  return {
    total,
    completed,
    approved,
    inProgress,
    withWebsite,
    sheetsCount: wb.sheets.length,
    rate: total > 0 ? Math.round((completed / total) * 100) : 0,
    liabilityInr: completed * PAYOUT_PER_CLIENT_INR,
  };
}

function createJamaicaPlaceholderWorkbook(): Workbook {
  return {
    id: 'wb-jamaica',
    name: 'Jamaica',
    country: 'Jamaica',
    segment: 'Business Directory',
    summary: 'Jamaica partner directory ready for CSV upload or manual client row entries.',
    sheets: [
      {
        id: 'sh-jamaica-1',
        name: 'Jamaica Directory',
        rows: [],
      },
    ],
  };
}

function createSeedChecklist(): ChecklistItem[] {
  return [
    {
      id: 'chk-1',
      phase: 'Discovery',
      title: 'Verify minimum eligible team size (3+ employees)',
      detail: 'Confirm the partner organization employs at least three participating English-speaking staff.',
      done: true,
    },
    {
      id: 'chk-2',
      phase: 'Discovery',
      title: 'Audit compatible smartphone hardware',
      detail: 'Check that team members use iPhone 12+, Google Pixel 6+, or Samsung Galaxy S22+ devices.',
      done: true,
    },
    {
      id: 'chk-3',
      phase: 'Outreach',
      title: 'Share Video Data Partnership rate sheet',
      detail: 'Present $8–$10/hr compensation strictly for QA-approved footage across all eligible industries.',
      done: true,
    },
    {
      id: 'chk-4',
      phase: 'Outreach',
      title: 'Update Status 1, Status 2, Owner, and Notes in workbook',
      detail: 'Record every call outcome inside the exact country sheet (Venezuela, South Africa, Perth, Jamaica).',
      done: false,
    },
    {
      id: 'chk-5',
      phase: 'Compliance',
      title: 'Brief team on PII & privacy exclusions',
      detail: 'Review rules excluding customer records, screens, payment data, IDs, and non-consenting bystanders.',
      done: false,
    },
    {
      id: 'chk-6',
      phase: 'Compliance',
      title: 'Collect signed participant consent forms',
      detail: 'Every filmed team member signs release consent before the first test session begins.',
      done: false,
    },
    {
      id: 'chk-7',
      phase: 'QA Review',
      title: 'Submit and clear 1080p horizontal test clip',
      detail: 'Verify framing, lighting, natural workflow pacing, and zero staging prior to full batch capture.',
      done: false,
    },
    {
      id: 'chk-8',
      phase: 'Settlement',
      title: 'Mark Status Completed for ₹5,000 payroll sync',
      detail: 'Once onboarding and QA approval finish, update Status 1 or Status 2 to Completed to trigger INR credit.',
      done: false,
    },
  ];
}

// ============================================================================
// Reusable UI Components
// ============================================================================

function ResilientImage({
  src,
  alt,
  className,
  fallbackTitle,
  fallbackSubtitle,
}: {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle: string;
  fallbackSubtitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-teal-950 p-6 text-center text-white ${className || ''}`}
      >
        <Globe2 className="mb-3 h-8 w-8 text-teal-400/80" />
        <p className="font-display text-sm font-semibold">{fallbackTitle}</p>
        {fallbackSubtitle && (
          <p className="mt-1 text-xs text-slate-300">{fallbackSubtitle}</p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

/** Crisp Excel-inspired workbook file badge for the clickable country tiles */
function ExcelFileMark() {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[#1D6F42] text-white shadow-xs"
    >
      <span className="font-display text-base font-extrabold leading-none">X</span>
      <span className="absolute right-1.5 top-1.5 grid grid-cols-2 gap-[2px] opacity-65">
        <span className="h-[3px] w-[3px] rounded-[0.5px] bg-white" />
        <span className="h-[3px] w-[3px] rounded-[0.5px] bg-white" />
        <span className="h-[3px] w-[3px] rounded-[0.5px] bg-white" />
        <span className="h-[3px] w-[3px] rounded-[0.5px] bg-white" />
      </span>
    </div>
  );
}

// ============================================================================
// Main Application
// ============================================================================

export default function App() {
  // Entry welcome screen
  const [showEntry, setShowEntry] = useState(true);

  // Navigation & Auth
  const [role, setRole] = useState<Role>('public');
  const [activeTab, setActiveTab] = useState<TabId>('work');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Modals
  const [authModal, setAuthModal] = useState<null | 'employee' | 'admin'>(null);
  const [passInput, setPassInput] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [authError, setAuthError] = useState('');

  const [newWbModal, setNewWbModal] = useState(false);
  const [newWbName, setNewWbName] = useState('');
  const [newWbCountry, setNewWbCountry] = useState('');
  const [newWbSegment, setNewWbSegment] = useState('Business Directory');
  const [newWbSheet, setNewWbSheet] = useState('Primary Directory');

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [newSheetModal, setNewSheetModal] = useState(false);
  const [newSheetName, setNewSheetName] = useState('');

  // Persisted workspace data
  const [workbooks, setWorkbooks] = useState<Workbook[]>([]);
  const [loadingWorkbooks, setLoadingWorkbooks] = useState(true);
  const [checklist, setChecklist] = useState<ChecklistItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PersistedState>;
        if (Array.isArray(parsed.checklist) && parsed.checklist.length > 0) {
          return parsed.checklist;
        }
      }
    } catch {
      // Ignore storage errors
    }
    return createSeedChecklist();
  });

  // Load real CSV directories from /assets/aistudio/...
  const fetchBundledWorkbooks = useCallback(async (): Promise<Workbook[]> => {
    const loaded = await Promise.all(
      CSV_SOURCES.map(async (src) => {
        try {
          const res = await fetch(src.url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const csvText = await res.text();
          const rows = rowsFromCsv(csvText);
          return {
            id: src.id,
            name: src.name,
            country: src.country,
            segment: src.segment,
            summary: src.summary,
            sheets: [
              {
                id: `${src.id}-sh-1`,
                name: src.sheetName,
                rows,
              },
            ],
          } satisfies Workbook;
        } catch {
          return {
            id: src.id,
            name: src.name,
            country: src.country,
            segment: src.segment,
            summary: src.summary,
            sheets: [
              {
                id: `${src.id}-sh-1`,
                name: src.sheetName,
                rows: [],
              },
            ],
          } satisfies Workbook;
        }
      })
    );
    return [...loaded, createJamaicaPlaceholderWorkbook()];
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as Partial<PersistedState>;
          if (Array.isArray(parsed.workbooks) && parsed.workbooks.length > 0) {
            if (active) {
              setWorkbooks(parsed.workbooks);
              setLoadingWorkbooks(false);
            }
            return;
          }
        }
      } catch {
        // Proceed to fetch bundled CSVs
      }

      const fresh = await fetchBundledWorkbooks();
      if (active) {
        setWorkbooks(fresh);
        setLoadingWorkbooks(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, [fetchBundledWorkbooks]);

  // Persist changes to localStorage once loaded
  useEffect(() => {
    if (loadingWorkbooks || workbooks.length === 0) return;
    try {
      const payload: PersistedState = { workbooks, checklist };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Storage full or unavailable
    }
  }, [workbooks, checklist, loadingWorkbooks]);

  // Employee Portal state
  const [empSubView, setEmpSubView] = useState<'workbooks' | 'payroll'>('workbooks');
  const [openWorkbookId, setOpenWorkbookId] = useState<string | null>(null);
  const [activeSheetId, setActiveSheetId] = useState<string | null>(null);

  // Spreadsheet filters
  const [searchQuery, setSearchQuery] = useState('');
  const [status1Filter, setStatus1Filter] = useState<'All' | Status1>('All');
  const [status2Filter, setStatus2Filter] = useState<'All' | Status2>('All');
  const [ownerFilter, setOwnerFilter] = useState<string>('All');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  // Payroll Calculator state
  const [payrollScopeWb, setPayrollScopeWb] = useState<string>('all');
  const [payrollScopeOwner, setPayrollScopeOwner] = useState<string>('all');
  const [simClients, setSimClients] = useState<number>(3);
  const [bonusInr, setBonusInr] = useState<number>(0);
  const [deductionsInr, setDeductionsInr] = useState<number>(0);

  // Toast feedback
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const csvNewWbInputRef = useRef<HTMLInputElement | null>(null);

  // Close modals on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAuthModal(null);
        setNewWbModal(false);
        setResetModalOpen(false);
        setNewSheetModal(false);
        setEditingNoteId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const notify = (text: string, tone: ToastMessage['tone'] = 'neutral') => {
    const id = uid();
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  // Global aggregate metrics
  const globalTotals = useMemo(() => {
    const allRows = workbooks.flatMap((wb) => wb.sheets.flatMap((s) => s.rows));
    const completed = allRows.filter(isRowCompleted).length;
    const approved = allRows.filter((r) => r.status1 === 'Approved' && !isRowCompleted(r)).length;
    const inProgress = allRows.filter(isRowInProgress).length;
    const totalSheets = workbooks.reduce((acc, wb) => acc + wb.sheets.length, 0);
    return {
      workbooks: workbooks.length,
      totalSheets,
      prospects: allRows.length,
      completed,
      approved,
      inProgress,
      liabilityInr: completed * PAYOUT_PER_CLIENT_INR,
    };
  }, [workbooks]);

  const allOwners = useMemo(() => {
    const set = new Set<string>(DEFAULT_OWNERS);
    workbooks.forEach((wb) =>
      wb.sheets.forEach((s) =>
        s.rows.forEach((r) => {
          if (r.owner.trim()) set.add(r.owner.trim());
        })
      )
    );
    return Array.from(set).sort((a, b) => (a === 'Unassigned' ? -1 : b === 'Unassigned' ? 1 : a.localeCompare(b)));
  }, [workbooks]);

  const employeeStats = useMemo(() => {
    const map = new Map<string, { owner: string; total: number; active: number; completed: number }>();
    workbooks.forEach((wb) =>
      wb.sheets.forEach((s) =>
        s.rows.forEach((r) => {
          const name = r.owner.trim() || 'Unassigned';
          const entry = map.get(name) || { owner: name, total: 0, active: 0, completed: 0 };
          entry.total += 1;
          if (isRowCompleted(r)) entry.completed += 1;
          if (isRowInProgress(r) || r.status1 === 'Approved') {
            entry.active += 1;
          }
          map.set(name, entry);
        })
      )
    );
    return Array.from(map.values()).sort(
      (a, b) => b.completed - a.completed || b.total - a.total
    );
  }, [workbooks]);

  const activeWorkbook = useMemo(
    () => workbooks.find((w) => w.id === openWorkbookId) || null,
    [workbooks, openWorkbookId]
  );

  const activeSheet = useMemo(() => {
    if (!activeWorkbook) return null;
    return activeWorkbook.sheets.find((s) => s.id === activeSheetId) || activeWorkbook.sheets[0] || null;
  }, [activeWorkbook, activeSheetId]);

  const filteredRows = useMemo(() => {
    if (!activeSheet) return [];
    const q = searchQuery.trim().toLowerCase();
    return activeSheet.rows.filter((r) => {
      if (status1Filter !== 'All' && r.status1 !== status1Filter) return false;
      if (status2Filter !== 'All' && r.status2 !== status2Filter) return false;
      if (ownerFilter !== 'All' && r.owner !== ownerFilter) return false;
      if (!q) return true;
      return (
        r.businessName.toLowerCase().includes(q) ||
        r.contactNumber.toLowerCase().includes(q) ||
        r.website.toLowerCase().includes(q) ||
        r.status1.toLowerCase().includes(q) ||
        r.status2.toLowerCase().includes(q) ||
        r.owner.toLowerCase().includes(q) ||
        r.notes.toLowerCase().includes(q)
      );
    });
  }, [activeSheet, searchQuery, status1Filter, status2Filter, ownerFilter]);

  // Payroll calculations synced with real Completed rows
  const payrollCalc = useMemo(() => {
    const matchingRows = workbooks
      .filter((wb) => payrollScopeWb === 'all' || wb.id === payrollScopeWb)
      .flatMap((wb) => wb.sheets.flatMap((s) => s.rows))
      .filter((r) => payrollScopeOwner === 'all' || r.owner === payrollScopeOwner);

    const syncedCompleted = matchingRows.filter(isRowCompleted).length;
    const approvedPipeline = matchingRows.filter((r) => r.status1 === 'Approved' && !isRowCompleted(r)).length;
    const confirmedBase = syncedCompleted * PAYOUT_PER_CLIENT_INR;
    const simulatedBase = Math.max(0, simClients) * PAYOUT_PER_CLIENT_INR;
    const safeBonus = Math.max(0, bonusInr);
    const safeDeductions = Math.max(0, deductionsInr);

    const confirmedNet = confirmedBase + safeBonus - safeDeductions;
    const projectedGross = confirmedBase + simulatedBase + safeBonus;
    const projectedNet = projectedGross - safeDeductions;

    const breakdownByWorkbook = workbooks.map((wb) => {
      const count = wb.sheets
        .flatMap((s) => s.rows)
        .filter(
          (r) =>
            isRowCompleted(r) &&
            (payrollScopeOwner === 'all' || r.owner === payrollScopeOwner)
        ).length;
      return {
        id: wb.id,
        name: wb.name,
        country: wb.country,
        completed: count,
        amount: count * PAYOUT_PER_CLIENT_INR,
      };
    });

    return {
      syncedCompleted,
      approvedPipeline,
      confirmedBase,
      simulatedBase,
      confirmedNet,
      projectedGross,
      projectedNet,
      breakdownByWorkbook,
    };
  }, [workbooks, payrollScopeWb, payrollScopeOwner, simClients, bonusInr, deductionsInr]);

  // ============================================================================
  // Handlers
  // ============================================================================

  const openAuthGate = (kind: 'employee' | 'admin') => {
    setAuthModal(kind);
    setPassInput('');
    setShowPass(false);
    setAuthError('');
    setMobileMenuOpen(false);
  };

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = passInput.trim();
    if (authModal === 'employee') {
      if (cleaned === EMPLOYEE_PASSCODE) {
        setRole((prev) => (prev === 'admin' ? 'admin' : 'employee'));
        setActiveTab('employee');
        setEmpSubView('workbooks');
        setAuthModal(null);
        setPassInput('');
        notify('Employee Portal unlocked.', 'success');
      } else {
        setAuthError('Incorrect employee key. Please try again.');
      }
    } else if (authModal === 'admin') {
      if (cleaned === ADMIN_PASSKEY) {
        setRole('admin');
        setActiveTab('admin');
        setAuthModal(null);
        setPassInput('');
        notify('Admin Command Center unlocked.', 'success');
      } else {
        setAuthError('Invalid admin pass key. Access denied.');
      }
    }
  };

  const handleSignOut = () => {
    setRole('public');
    setOpenWorkbookId(null);
    setActiveSheetId(null);
    if (activeTab === 'employee' || activeTab === 'admin') {
      setActiveTab('work');
    }
    notify('Signed out of protected workspace.');
  };

  const openWorkbook = (wbId: string, sheetId?: string) => {
    const wb = workbooks.find((w) => w.id === wbId);
    if (!wb) return;
    setOpenWorkbookId(wb.id);
    setActiveSheetId(sheetId || wb.sheets[0]?.id || null);
    setSearchQuery('');
    setStatus1Filter('All');
    setStatus2Filter('All');
    setOwnerFilter('All');
    setEditingNoteId(null);
    setEmpSubView('workbooks');
    setActiveTab('employee');
  };

  const updateRowField = <K extends keyof ClientRow>(
    wbId: string,
    sheetId: string,
    rowId: string,
    field: K,
    value: ClientRow[K]
  ) => {
    setWorkbooks((prev) =>
      prev.map((wb) => {
        if (wb.id !== wbId) return wb;
        return {
          ...wb,
          sheets: wb.sheets.map((s) => {
            if (s.id !== sheetId) return s;
            return {
              ...s,
              rows: s.rows.map((r) => {
                if (r.id !== rowId) return r;
                return { ...r, [field]: value, updatedAt: todayISO() };
              }),
            };
          }),
        };
      })
    );
  };

  const handleAddRow = () => {
    if (!activeWorkbook || !activeSheet) return;
    const newRow: ClientRow = {
      id: uid(),
      businessName: 'New Business Prospect',
      contactNumber: '',
      website: '',
      status1: 'Not Contacted',
      status2: 'Pending',
      owner: ownerFilter !== 'All' ? ownerFilter : 'Unassigned',
      notes: '',
      updatedAt: todayISO(),
    };
    setWorkbooks((prev) =>
      prev.map((wb) => {
        if (wb.id !== activeWorkbook.id) return wb;
        return {
          ...wb,
          sheets: wb.sheets.map((s) =>
            s.id === activeSheet.id ? { ...s, rows: [newRow, ...s.rows] } : s
          ),
        };
      })
    );
    setSearchQuery('');
    setStatus1Filter('All');
    setStatus2Filter('All');
    notify(`Added row to ${activeWorkbook.name}.`, 'success');
  };

  const handleDeleteRow = (rowId: string) => {
    if (!activeWorkbook || !activeSheet) return;
    setWorkbooks((prev) =>
      prev.map((wb) => {
        if (wb.id !== activeWorkbook.id) return wb;
        return {
          ...wb,
          sheets: wb.sheets.map((s) =>
            s.id === activeSheet.id ? { ...s, rows: s.rows.filter((r) => r.id !== rowId) } : s
          ),
        };
      })
    );
    notify('Business row removed.');
  };

  const handleCreateWorkbook = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newWbName.trim();
    const country = newWbCountry.trim() || name;
    if (!name) return;
    const sheetId = uid();
    const wbId = `wb-${uid()}`;
    const wb: Workbook = {
      id: wbId,
      name,
      country,
      segment: newWbSegment.trim() || 'Business Directory',
      summary: `Country outreach directory for businesses located in ${country}.`,
      sheets: [
        {
          id: sheetId,
          name: newWbSheet.trim() || `${name} Directory`,
          rows: [],
        },
      ],
    };
    setWorkbooks((prev) => [...prev, wb]);
    setNewWbModal(false);
    setNewWbName('');
    setNewWbCountry('');
    setNewWbSegment('Business Directory');
    setNewWbSheet('Primary Directory');
    openWorkbook(wbId, sheetId);
    notify(`Created Excel workbook "${name}".`, 'success');
  };

  const handleCreateSheetTab = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkbook) return;
    const name = newSheetName.trim();
    if (!name) return;
    const sheetId = uid();
    setWorkbooks((prev) =>
      prev.map((wb) =>
        wb.id === activeWorkbook.id
          ? { ...wb, sheets: [...wb.sheets, { id: sheetId, name, rows: [] }] }
          : wb
      )
    );
    setActiveSheetId(sheetId);
    setNewSheetName('');
    setNewSheetModal(false);
    notify(`Added sheet tab "${name}".`, 'success');
  };

  const handleExportActiveSheet = (wb: Workbook, sheet?: SheetTab | null) => {
    const headers = [
      'Business Name',
      'Contact Number',
      'Website',
      'Status 1',
      'Status 2',
      'Owner',
      'Notes',
      'Payout (INR)',
      'Updated',
    ];
    const targetRows = sheet ? sheet.rows : wb.sheets.flatMap((s) => s.rows);
    const data = targetRows.map((r) => [
      r.businessName,
      r.contactNumber,
      r.website,
      r.status1,
      r.status2,
      r.owner,
      r.notes,
      isRowCompleted(r) ? PAYOUT_PER_CLIENT_INR : 0,
      r.updatedAt,
    ]);
    const slug = `${wb.name}${sheet ? `-${sheet.name}` : ''}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    downloadCsv(`${slug}.csv`, headers, data);
    notify(`Exported ${data.length} row${data.length === 1 ? '' : 's'} to CSV.`, 'success');
  };

  const handleImportCsvIntoSheet = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !activeWorkbook || !activeSheet) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const imported = rowsFromCsv(text);
      if (imported.length === 0) {
        notify('CSV contained no readable business rows.', 'error');
        return;
      }
      setWorkbooks((prev) =>
        prev.map((wb) =>
          wb.id === activeWorkbook.id
            ? {
                ...wb,
                sheets: wb.sheets.map((s) =>
                  s.id === activeSheet.id ? { ...s, rows: [...imported, ...s.rows] } : s
                ),
              }
            : wb
        )
      );
      notify(`Imported ${imported.length} businesses into "${activeSheet.name}".`, 'success');
    };
    reader.readAsText(file);
  };

  const handleImportCsvAsNewWorkbook = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const imported = rowsFromCsv(text);
      if (imported.length === 0) {
        notify('CSV contained no readable business rows.', 'error');
        return;
      }
      const cleanName =
        file.name
          .replace(/\.csv$/i, '')
          .replace(/[_-]+/g, ' ')
          .trim() || 'Imported Directory';
      const wbId = `wb-${uid()}`;
      const sheetId = uid();
      const wb: Workbook = {
        id: wbId,
        name: cleanName,
        country: cleanName,
        segment: 'CSV Directory',
        summary: `Imported country workbook containing ${imported.length} businesses.`,
        sheets: [{ id: sheetId, name: `${cleanName} Sheet`, rows: imported }],
      };
      setWorkbooks((prev) => [...prev, wb]);
      openWorkbook(wbId, sheetId);
      notify(`Created "${cleanName}" with ${imported.length} businesses.`, 'success');
    };
    reader.readAsText(file);
  };

  const handleExportPayrollCsv = () => {
    const headers = ['Workbook', 'Country', 'Completed Clients', 'Rate (INR)', 'Confirmed Payout (INR)'];
    const data = payrollCalc.breakdownByWorkbook.map((b) => [
      b.name,
      b.country,
      b.completed,
      PAYOUT_PER_CLIENT_INR,
      b.amount,
    ]);
    data.push(['Simulated Additional', '-', Math.max(0, simClients), PAYOUT_PER_CLIENT_INR, payrollCalc.simulatedBase]);
    data.push(['Bonus', '-', 0, 0, Math.max(0, bonusInr)]);
    data.push(['Deductions', '-', 0, 0, -Math.max(0, deductionsInr)]);
    data.push([
      'Projected Net Payable',
      '-',
      payrollCalc.syncedCompleted + Math.max(0, simClients),
      PAYOUT_PER_CLIENT_INR,
      payrollCalc.projectedNet,
    ]);
    downloadCsv('nexusvett-inr-payroll.csv', headers, data);
    notify('Exported INR payroll summary CSV.', 'success');
  };

  const handleExportAdminSummaryCsv = () => {
    const headers = [
      'Workbook',
      'Country',
      'Segment',
      'Sheets',
      'Total Businesses',
      'In Progress',
      'Approved',
      'Completed',
      'Completion %',
      'INR Liability',
    ];
    const data = workbooks.map((wb) => {
      const st = getWorkbookStats(wb);
      return [
        wb.name,
        wb.country,
        wb.segment,
        st.sheetsCount,
        st.total,
        st.inProgress,
        st.approved,
        st.completed,
        `${st.rate}%`,
        st.liabilityInr,
      ];
    });
    downloadCsv('nexusvett-admin-summary.csv', headers, data);
    notify('Exported global country summary CSV.', 'success');
  };

  const handleResetData = async () => {
    setResetModalOpen(false);
    setLoadingWorkbooks(true);
    localStorage.removeItem(STORAGE_KEY);
    const fresh = await fetchBundledWorkbooks();
    setWorkbooks(fresh);
    setChecklist(createSeedChecklist());
    setOpenWorkbookId(null);
    setActiveSheetId(null);
    setPayrollScopeWb('all');
    setPayrollScopeOwner('all');
    setSimClients(3);
    setBonusInr(0);
    setDeductionsInr(0);
    setLoadingWorkbooks(false);
    notify('Restored original Venezuela, South Africa, Perth, and Jamaica directories.', 'success');
  };

  const toggleChecklistItem = (id: string) => {
    setChecklist((prev) => prev.map((c) => (c.id === id ? { ...c, done: !c.done } : c)));
  };

  const completedChecklistCount = checklist.filter((c) => c.done).length;

  // ============================================================================
  // Entry Welcome Screen
  // ============================================================================

  if (showEntry) {
    return (
      <div className="relative min-h-screen w-full overflow-hidden bg-slate-950 text-white">
        <ResilientImage
          src={IMG_WELCOME}
          alt="NexusVett Network global operations center at dusk"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
          fallbackTitle="NexusVett Network"
          fallbackSubtitle="Global Video Data Collection Operations"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/65 to-slate-950/50"
        />

        <div className="relative z-10 flex min-h-screen flex-col justify-between px-6 py-8 md:px-12 md:py-10 lg:px-16">
          <div className="flex items-center justify-between">
            <span className="font-display text-lg font-semibold tracking-tight text-white">
              NexusVett Network
            </span>
            <span className="hidden text-xs tracking-wide text-slate-300 sm:inline">
              Video Data Collection Partnership
            </span>
          </div>

          <main className="mx-auto my-auto flex w-full max-w-4xl flex-col items-center py-12 text-center">
            <p className="text-xs font-medium tracking-wide text-teal-300">
              Global Operations Hub · Regional Workbooks · INR Payroll
            </p>
            <h1
              className="mt-4 font-display font-bold tracking-tight text-white"
              style={{
                fontSize: 'clamp(2.5rem, 5.2vw, 4.25rem)',
                lineHeight: 1.06,
                textWrap: 'balance',
              }}
            >
              Welcome to NexusVett Network
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-200 md:text-lg">
              Country-mapped Excel workbooks for Venezuela, South Africa, Perth, and Jamaica,
              live outreach tracking, and automated ₹5,000 per completed client payroll.
            </p>

            <div className="mt-10">
              <button
                type="button"
                onClick={() => setShowEntry(false)}
                className="group inline-flex min-h-[48px] items-center gap-3 rounded-md bg-teal-600 px-8 py-3.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-teal-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-400"
              >
                Click Here
                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </main>

          <footer className="flex flex-col items-center justify-between gap-2 border-t border-white/15 pt-5 text-xs text-slate-300 sm:flex-row">
            <span>Venezuela · South Africa · Perth · Jamaica</span>
            <span>Partner Rate $8–$10/hr · Payout ₹5,000 / Completed Client</span>
          </footer>
        </div>
      </div>
    );
  }

  // ============================================================================
  // Authenticated / Public App Shell
  // ============================================================================

  const navItems: { id: TabId; label: string; visible: boolean }[] = [
    { id: 'work', label: 'About the Work', visible: true },
    { id: 'about', label: 'About', visible: true },
    { id: 'more', label: 'More', visible: true },
    { id: 'employee', label: 'Employee Portal', visible: role === 'employee' || role === 'admin' },
    { id: 'admin', label: 'Admin Command', visible: role === 'admin' },
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] text-slate-900">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setActiveTab('work')}
            className="shrink-0 whitespace-nowrap font-display text-lg font-bold tracking-tight text-slate-900 transition-colors hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            NexusVett Network
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex lg:gap-7"
          >
            {navItems
              .filter((item) => item.visible)
              .map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`shrink-0 whitespace-nowrap border-b-2 py-5 text-sm font-medium transition-colors duration-150 ${
                      isActive
                        ? 'border-teal-700 text-teal-800'
                        : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
          </nav>

          <div className="hidden shrink-0 items-center gap-2.5 md:flex">
            {role === 'public' ? (
              <>
                <button
                  type="button"
                  onClick={() => openAuthGate('employee')}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
                >
                  <Lock className="h-3.5 w-3.5 text-slate-500" />
                  Employee Login
                </button>
                <button
                  type="button"
                  onClick={() => openAuthGate('admin')}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
                >
                  <KeyRound className="h-3.5 w-3.5 text-teal-400" />
                  Admin Pass Key
                </button>
              </>
            ) : (
              <>
                <span className="whitespace-nowrap text-xs font-medium text-slate-500">
                  {role === 'admin' ? 'Admin Access' : 'Employee Access'}
                </span>
                {role === 'employee' && (
                  <button
                    type="button"
                    onClick={() => openAuthGate('admin')}
                    className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-teal-700" />
                    Admin Pass Key
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </>
            )}
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-slate-200 text-slate-700 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
            <div className="flex flex-col gap-1">
              {navItems
                .filter((item) => item.visible)
                .map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`min-h-[44px] rounded-md px-3 text-left text-sm font-medium ${
                      activeTab === item.id
                        ? 'bg-teal-50 text-teal-800'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
            </div>
            <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4">
              {role === 'public' ? (
                <>
                  <button
                    type="button"
                    onClick={() => openAuthGate('employee')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800"
                  >
                    <Lock className="h-4 w-4 text-slate-500" />
                    Employee Login
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthGate('admin')}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-slate-900 px-4 text-sm font-semibold text-white"
                  >
                    <KeyRound className="h-4 w-4 text-teal-400" />
                    Admin Pass Key
                  </button>
                </>
              ) : (
                <>
                  {role === 'employee' && (
                    <button
                      type="button"
                      onClick={() => openAuthGate('admin')}
                      className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800"
                    >
                      <KeyRound className="h-4 w-4 text-teal-700" />
                      Admin Pass Key
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      handleSignOut();
                      setMobileMenuOpen(false);
                    }}
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-md bg-slate-100 px-4 text-sm font-semibold text-slate-700"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* ================================================================ */}
        {/* TAB: ABOUT THE WORK                                              */}
        {/* ================================================================ */}
        {activeTab === 'work' && (
          <div className="space-y-12">
            <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
              <div className="flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-7 sm:p-10 lg:col-span-7">
                <div>
                  <p className="text-xs font-medium text-teal-700">
                    Global Program · English · All Industries
                  </p>
                  <h1
                    className="mt-3 font-display font-bold tracking-tight text-slate-900"
                    style={{
                      fontSize: 'clamp(2rem, 3.6vw, 3rem)',
                      lineHeight: 1.1,
                      textWrap: 'balance',
                    }}
                  >
                    Video Data Collection Partnership
                  </h1>
                  <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-slate-600">
                    We partner with operating businesses across Venezuela, South Africa, Perth,
                    and Jamaica to record authentic workplace workflows using modern smartphones.
                    Approved footage is compensated at{' '}
                    <strong className="font-semibold text-slate-900">$8–$10/hr</strong> to the
                    partner company, while internal outreach staff earn{' '}
                    <strong className="font-semibold text-slate-900">
                      ₹5,000 per completed client
                    </strong>
                    .
                  </p>

                  <div className="mt-8 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        role === 'employee' || role === 'admin'
                          ? setActiveTab('employee')
                          : openAuthGate('employee')
                      }
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800"
                    >
                      <FileSpreadsheet className="h-4 w-4" />
                      {role === 'employee' || role === 'admin'
                        ? 'Open Employee Portal'
                        : 'Enter as Employee'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        role === 'admin' ? setActiveTab('admin') : openAuthGate('admin')
                      }
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-50"
                    >
                      <ShieldCheck className="h-4 w-4 text-slate-600" />
                      {role === 'admin' ? 'Open Admin Command' : 'Enter as Admin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('more')}
                      className="inline-flex min-h-[44px] items-center gap-1.5 px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
                    >
                      Outreach Checklist
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-8 border-t border-slate-100 pt-5 text-xs text-slate-500">
                  Minimum 3 eligible employees per partner · iPhone 12+ / Pixel 6+ / Galaxy S22+ · PII rules enforced
                </div>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-900 lg:col-span-5">
                <ResilientImage
                  src={IMG_PARTNERSHIP}
                  alt="Small team recording everyday workplace workflows on a modern smartphone"
                  className="h-full min-h-[280px] w-full object-cover object-center lg:h-full"
                  fallbackTitle="Workplace Video Capture"
                  fallbackSubtitle="Natural lighting · Horizontal 1080p+"
                />
              </div>
            </section>

            {/* Key Figures Strip */}
            <section className="grid grid-cols-2 divide-y divide-slate-200 overflow-hidden rounded-lg border border-slate-200 bg-white sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Employee Payout</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-teal-800">
                  ₹5,000
                </p>
                <p className="mt-1 text-xs text-slate-500">Per completed client</p>
              </div>
              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Partner Footage Rate</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  $8–$10/hr
                </p>
                <p className="mt-1 text-xs text-slate-500">Approved footage only</p>
              </div>
              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Loaded Businesses</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {loadingWorkbooks ? '—' : globalTotals.prospects}
                </p>
                <p className="mt-1 text-xs text-slate-500">Across country sheets</p>
              </div>
              <div className="p-6">
                <p className="text-xs font-medium text-slate-500">Country Directories</p>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                  {loadingWorkbooks ? '—' : globalTotals.workbooks}
                </p>
                <p className="mt-1 text-xs text-slate-500">Venezuela, SA, Perth, Jamaica</p>
              </div>
            </section>

            {/* Specifications */}
            <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="rounded-lg border border-slate-200 bg-white p-7 sm:p-8">
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
                  01. Eligibility & Device Standards
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Confirm every requirement below before advancing a business past initial outreach.
                </p>

                <dl className="mt-6 divide-y divide-slate-100 text-sm">
                  <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                    <dt className="font-medium text-slate-900">Company Headcount</dt>
                    <dd className="text-slate-600">Minimum 3 eligible participating employees</dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                    <dt className="font-medium text-slate-900">Geography & Language</dt>
                    <dd className="text-slate-600">Global · English-speaking teams</dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                    <dt className="font-medium text-slate-900">Eligible Industries</dt>
                    <dd className="text-slate-600">Open to all industries & operating spaces</dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                    <dt className="font-medium text-slate-900">Apple Devices</dt>
                    <dd className="font-mono text-xs text-slate-700">iPhone 12 or newer</dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                    <dt className="font-medium text-slate-900">Google Devices</dt>
                    <dd className="font-mono text-xs text-slate-700">Pixel 6 or newer</dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3.5 sm:flex-row sm:items-center">
                    <dt className="font-medium text-slate-900">Samsung Devices</dt>
                    <dd className="font-mono text-xs text-slate-700">Galaxy S22 or newer</dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-7 sm:p-8">
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
                  02. PII Protection, QA & Payout Rules
                </h2>
                <p className="mt-2 text-sm text-slate-600">
                  Footage failing privacy or framing QA is excluded from billable hours and payout counts.
                </p>

                <dl className="mt-6 divide-y divide-slate-100 text-sm">
                  <div className="py-3.5">
                    <dt className="font-medium text-slate-900">Zero Personal Data (PII)</dt>
                    <dd className="mt-1 text-slate-600">
                      Never film customer records, computer screens with live client data, payment cards, IDs, or private addresses.
                    </dd>
                  </div>
                  <div className="py-3.5">
                    <dt className="font-medium text-slate-900">Participant Consent</dt>
                    <dd className="mt-1 text-slate-600">
                      Every employee appearing on camera must sign release consent. Keep non-consenting bystanders outside the frame.
                    </dd>
                  </div>
                  <div className="py-3.5">
                    <dt className="font-medium text-slate-900">Capture & QA Standards</dt>
                    <dd className="mt-1 text-slate-600">
                      Horizontal 1080p+ framing, steady placement, adequate daylight, authentic work activity, and no staged or duplicate clips.
                    </dd>
                  </div>
                  <div className="py-3.5">
                    <dt className="font-medium text-slate-900">Compensation Split</dt>
                    <dd className="mt-1 text-slate-600">
                      Partner organizations earn <strong className="font-semibold text-slate-900">$8–$10/hr</strong> strictly for QA-approved footage. Outreach employees receive <strong className="font-semibold text-teal-800">₹5,000</strong> for each workbook row marked <span className="font-mono text-xs text-emerald-800">Completed</span>.
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB: ABOUT                                                       */}
        {/* ================================================================ */}
        {activeTab === 'about' && (
          <div className="space-y-10">
            <section className="rounded-lg border border-slate-200 bg-white p-7 sm:p-10">
              <div className="max-w-3xl">
                <p className="text-xs font-medium text-teal-700">Platform Overview</p>
                <h1
                  className="mt-2 font-display font-bold tracking-tight text-slate-900"
                  style={{ fontSize: 'clamp(1.85rem, 3vw, 2.5rem)', textWrap: 'balance' }}
                >
                  Country-Mapped Excel Directories & INR Payroll
                </h1>
                <p className="mt-4 text-[15px] leading-relaxed text-slate-600">
                  Every sheet inside NexusVett Network is named for the exact country, state, or
                  city its businesses belong to. Opening <strong className="font-semibold text-slate-900">Venezuela</strong>{' '}
                  loads businesses located in Venezuela; opening <strong className="font-semibold text-slate-900">South Africa</strong>{' '}
                  loads South African businesses; opening <strong className="font-semibold text-slate-900">Perth</strong>{' '}
                  loads Perth small businesses.
                </p>
              </div>

              <div className="mt-8 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                <ResilientImage
                  src={IMG_WORLD_MAP}
                  alt="Cartographic map connecting Venezuela, Jamaica, South Africa, and Perth"
                  className="max-h-[420px] w-full object-cover object-center"
                  fallbackTitle="Global Partner Coverage"
                  fallbackSubtitle="Venezuela · South Africa · Perth · Jamaica"
                />
              </div>
            </section>

            <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-white p-7">
                <p className="font-mono text-xs font-medium text-teal-700">01</p>
                <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                  Country-Named Excel Tiles
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Inside the Employee Portal, each country appears as a dedicated Excel-styled file
                  card. Click any country to go straight inside its live interactive spreadsheet.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-7">
                <p className="font-mono text-xs font-medium text-teal-700">02</p>
                <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                  Dual-Status Live Tracking
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Update Business Name, Contact Number, Website links, Status 1, Status 2, Owner,
                  and Notes inline. Search across hundreds of local records instantly.
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-7">
                <p className="font-mono text-xs font-medium text-teal-700">03</p>
                <h2 className="mt-3 font-display text-lg font-bold text-slate-900">
                  Synced ₹5,000 Payroll
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Every business marked <span className="font-medium text-slate-900">Completed</span> in Status 1
                  or Status 2 immediately feeds both the Employee Payroll Calculator and Admin Liability KPIs.
                </p>
              </div>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-7 sm:p-8">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Current Network Snapshot
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Live totals synced across all country directories.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    role === 'public' ? openAuthGate('employee') : setActiveTab('employee')
                  }
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  {role === 'public' ? 'Employee Login to Open Sheets' : 'Open Country Sheets'}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-6 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-slate-500">Country Sheets</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                    {loadingWorkbooks ? '—' : globalTotals.workbooks}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Total Businesses</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
                    {loadingWorkbooks ? '—' : globalTotals.prospects}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Completed Clients</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
                    {loadingWorkbooks ? '—' : globalTotals.completed}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Synced Payroll</p>
                  <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-teal-800">
                    {formatINR(globalTotals.liabilityInr)}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB: MORE (Checklist & Regional Coverage)                        */}
        {/* ================================================================ */}
        {activeTab === 'more' && (
          <div className="space-y-10">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <section className="rounded-lg border border-slate-200 bg-white p-7 sm:p-8 lg:col-span-7">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
                  <div>
                    <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                      Outreach Workflow Checklist
                    </h1>
                    <p className="mt-1 text-sm text-slate-600">
                      Standard 8-step verification sequence before marking any client Completed.
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-semibold tabular-nums text-teal-800">
                      {completedChecklistCount} / {checklist.length} done
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        setChecklist((prev) => prev.map((c) => ({ ...c, done: false })))
                      }
                      className="mt-1 text-xs font-medium text-slate-500 underline-offset-2 hover:text-slate-800 hover:underline"
                    >
                      Clear checks
                    </button>
                  </div>
                </div>

                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full origin-left bg-teal-700 transition-transform duration-200"
                    style={{
                      transform: `scaleX(${checklist.length ? completedChecklistCount / checklist.length : 0})`,
                    }}
                  />
                </div>

                <ul className="mt-6 divide-y divide-slate-100">
                  {checklist.map((item) => (
                    <li key={item.id} className="py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleChecklistItem(item.id)}
                        className="flex w-full items-start gap-3.5 text-left transition-opacity hover:opacity-85"
                      >
                        {item.done ? (
                          <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
                        ) : (
                          <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`text-sm font-semibold ${
                                item.done ? 'text-slate-400 line-through' : 'text-slate-900'
                              }`}
                            >
                              {item.title}
                            </span>
                            <span className="text-xs text-slate-400">· {item.phase}</span>
                          </div>
                          <p
                            className={`mt-1 text-xs leading-relaxed ${
                              item.done ? 'text-slate-400' : 'text-slate-600'
                            }`}
                          >
                            {item.detail}
                          </p>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>

              <aside className="space-y-6 lg:col-span-5">
                <div className="rounded-lg border border-slate-200 bg-white p-7">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Quick Reference
                  </h2>
                  <dl className="mt-4 divide-y divide-slate-100 text-sm">
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-slate-600">Partner Rate</dt>
                      <dd className="font-mono font-medium tabular-nums text-slate-900">
                        $8–$10/hr approved
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-slate-600">Internal Payout</dt>
                      <dd className="font-mono font-medium tabular-nums text-teal-800">
                        ₹5,000 / client
                      </dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-slate-600">Min Employees</dt>
                      <dd className="font-mono font-medium tabular-nums text-slate-900">3+</dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-slate-600">iOS Floor</dt>
                      <dd className="font-mono font-medium text-slate-900">iPhone 12+</dd>
                    </div>
                    <div className="flex items-center justify-between py-2.5">
                      <dt className="text-slate-600">Android Floor</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        Pixel 6+ · S22+
                      </dd>
                    </div>
                  </dl>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-900 p-7 text-white">
                  <h2 className="font-display text-lg font-bold">Protected Portals</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Employees open country Excel directories and calculate INR payouts.
                    Administrators oversee global totals, liabilities, and workspace resets.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        role === 'public' ? openAuthGate('employee') : setActiveTab('employee')
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-500"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      {role === 'public' ? 'Employee Login' : 'Employee Portal'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        role === 'admin' ? setActiveTab('admin') : openAuthGate('admin')
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-white/25 bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-teal-300" />
                      {role === 'admin' ? 'Admin Command' : 'Admin Pass Key'}
                    </button>
                  </div>
                </div>
              </aside>
            </div>

            <section className="rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-7 py-5">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Regional Directory Coverage Summary
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Live overview of every country or city sheet in the network.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-6 py-3">Excel Directory</th>
                      <th className="px-4 py-3">Place / Country</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3 text-right">Businesses</th>
                      <th className="px-4 py-3 text-right">With Website</th>
                      <th className="px-4 py-3 text-right">In Progress</th>
                      <th className="px-4 py-3 text-right">Completed</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loadingWorkbooks ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-8 text-center text-xs text-slate-500">
                          Loading country directories...
                        </td>
                      </tr>
                    ) : (
                      workbooks.map((wb) => {
                        const st = getWorkbookStats(wb);
                        return (
                          <tr key={wb.id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5 font-semibold text-slate-900">{wb.name}</td>
                            <td className="px-4 py-3.5 text-slate-600">{wb.country}</td>
                            <td className="px-4 py-3.5 text-slate-600">{wb.segment}</td>
                            <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-700">
                              {st.total}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono tabular-nums text-slate-700">
                              {st.withWebsite}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono tabular-nums text-amber-700">
                              {st.inProgress}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-emerald-700">
                              {st.completed}
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  role === 'public'
                                    ? openAuthGate('employee')
                                    : openWorkbook(wb.id)
                                }
                                className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-teal-700 hover:text-teal-900"
                              >
                                {role === 'public' ? 'Unlock' : 'Open Excel'}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB: EMPLOYEE PORTAL (Excel Country Cards & Payroll)             */}
        {/* ================================================================ */}
        {activeTab === 'employee' && (role === 'employee' || role === 'admin') && (
          <div className="space-y-6">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium text-teal-700">
                  Employee Portal · {globalTotals.workbooks} Country Workbooks · {globalTotals.prospects} Businesses
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
                  {empSubView === 'payroll'
                    ? 'INR Payroll Calculator'
                    : activeWorkbook
                      ? `${activeWorkbook.name} — Excel Directory`
                      : 'Select a Country or Place Excel File'}
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setEmpSubView('workbooks')}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      empSubView === 'workbooks'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Excel Directories
                  </button>
                  <button
                    type="button"
                    onClick={() => setEmpSubView('payroll')}
                    className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      empSubView === 'payroll'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Calculator className="h-3.5 w-3.5" />
                    INR Payroll
                  </button>
                </div>

                {empSubView === 'workbooks' && (
                  <>
                    <input
                      ref={csvNewWbInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleImportCsvAsNewWorkbook}
                      className="hidden"
                    />
                    {!activeWorkbook && (
                      <button
                        type="button"
                        onClick={() => csvNewWbInputRef.current?.click()}
                        className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                      >
                        <Upload className="h-3.5 w-3.5 text-slate-500" />
                        Import CSV Directory
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setNewWbModal(true)}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                      New Country Sheet
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* SUB-VIEW 1A: CLICKABLE EXCEL COUNTRY CARDS */}
            {empSubView === 'workbooks' && !activeWorkbook && (
              <div className="space-y-4">
                <p className="text-sm text-slate-600">
                  Each Excel workbook is labeled with the country or city its businesses belong to.
                  Click any country file below to open it and manage outreach rows directly inside
                  the spreadsheet.
                </p>

                {loadingWorkbooks ? (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div
                        key={i}
                        className="h-52 animate-pulse rounded-lg border border-slate-200 bg-white"
                      />
                    ))}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
                    {workbooks.map((wb) => {
                      const st = getWorkbookStats(wb);
                      return (
                        <button
                          key={wb.id}
                          type="button"
                          onClick={() => openWorkbook(wb.id)}
                          className="group flex flex-col justify-between overflow-hidden rounded-lg border border-slate-200 bg-white text-left transition-all duration-150 hover:border-[#1D6F42] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D6F42]"
                        >
                          {/* Subtle Excel Green Top Ribbon */}
                          <div className="flex items-center justify-between bg-[#1D6F42] px-4 py-2 text-[11px] font-semibold text-white">
                            <span>Excel Workbook</span>
                            <span className="font-mono tabular-nums opacity-90">
                              {st.total} rows
                            </span>
                          </div>

                          <div className="flex flex-1 flex-col justify-between p-5">
                            <div>
                              <div className="flex items-center gap-3.5">
                                <ExcelFileMark />
                                <div className="min-w-0">
                                  <h2 className="truncate font-display text-lg font-bold text-slate-900 group-hover:text-[#1D6F42]">
                                    {wb.name}
                                  </h2>
                                  <p className="truncate text-xs text-slate-500">
                                    {wb.country} · {wb.segment}
                                  </p>
                                </div>
                              </div>

                              <p className="mt-4 text-xs leading-relaxed text-slate-600">
                                {wb.summary}
                              </p>
                            </div>

                            <div className="mt-5 border-t border-slate-100 pt-3.5">
                              <div className="grid grid-cols-3 gap-2 text-xs">
                                <div>
                                  <p className="text-[11px] text-slate-400">Active</p>
                                  <p className="font-mono font-semibold tabular-nums text-amber-700">
                                    {st.inProgress}
                                  </p>
                                </div>
                                <div>
                                  <p className="text-[11px] text-slate-400">Completed</p>
                                  <p className="font-mono font-semibold tabular-nums text-emerald-700">
                                    {st.completed}
                                  </p>
                                </div>
                                <div className="text-right">
                                  <p className="text-[11px] text-slate-400">Payout</p>
                                  <p className="font-mono font-semibold tabular-nums text-slate-900">
                                    {formatINR(st.liabilityInr)}
                                  </p>
                                </div>
                              </div>

                              <div className="mt-4 flex items-center justify-between text-xs font-semibold text-[#1D6F42]">
                                <span>
                                  {st.total === 0 ? 'Open to Upload CSV' : 'Open Excel Sheet'}
                                </span>
                                <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* SUB-VIEW 1B: INTERACTIVE EXCEL SPREADSHEET VIEWER */}
            {empSubView === 'workbooks' && activeWorkbook && activeSheet && (
              <div className="overflow-hidden rounded-lg border border-slate-300 bg-white">
                {/* Excel Workbook Green Identity Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#1D6F42] px-4 py-2 text-xs text-white">
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setOpenWorkbookId(null);
                        setActiveSheetId(null);
                      }}
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded bg-white/15 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white/25"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                      All Countries
                    </button>
                    <span className="font-display text-sm font-bold">{activeWorkbook.name}</span>
                    <span className="hidden text-white/75 sm:inline">
                      · Businesses in {activeWorkbook.country}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-white/90">
                    {activeSheet.rows.length} businesses ·{' '}
                    {activeSheet.rows.filter(isRowCompleted).length} completed
                  </span>
                </div>

                {/* Spreadsheet Toolbar */}
                <div className="flex flex-col gap-3 border-b border-slate-200 bg-slate-50 p-3.5 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative min-w-[220px] flex-1 sm:w-64 sm:flex-none">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder={`Search ${activeWorkbook.name} businesses...`}
                        className="w-full rounded-md border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1D6F42] focus:outline-none"
                      />
                    </div>

                    <select
                      aria-label="Filter by Status 1"
                      value={status1Filter}
                      onChange={(e) => setStatus1Filter(e.target.value as 'All' | Status1)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1D6F42] focus:outline-none"
                    >
                      <option value="All">Status 1: All</option>
                      {STATUS1_OPTIONS.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by Status 2"
                      value={status2Filter}
                      onChange={(e) => setStatus2Filter(e.target.value as 'All' | Status2)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1D6F42] focus:outline-none"
                    >
                      <option value="All">Status 2: All</option>
                      {STATUS2_OPTIONS.map((st) => (
                        <option key={st || 'blank'} value={st}>
                          {st || '(Blank)'}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by employee owner"
                      value={ownerFilter}
                      onChange={(e) => setOwnerFilter(e.target.value)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-[#1D6F42] focus:outline-none"
                    >
                      <option value="All">Owner: All</option>
                      {allOwners.map((ow) => (
                        <option key={ow} value={ow}>
                          {ow}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={csvInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleImportCsvIntoSheet}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={handleAddRow}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#1D6F42] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#175935]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Row
                    </button>
                    <button
                      type="button"
                      onClick={() => csvInputRef.current?.click()}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                    >
                      <Upload className="h-3.5 w-3.5 text-slate-500" />
                      Upload CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportActiveSheet(activeWorkbook, activeSheet)}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-500" />
                      Export CSV
                    </button>
                  </div>
                </div>

                {/* Excel Column Headers & Live Editable Grid */}
                <div className="max-h-[600px] overflow-auto">
                  <table className="w-full min-w-[1220px] border-collapse text-left text-xs">
                    <thead className="sticky top-0 z-10 bg-slate-100 text-[11px] font-semibold text-slate-600">
                      <tr>
                        <th className="w-11 border-b border-r border-slate-200 px-2 py-2.5 text-center font-mono">
                          #
                        </th>
                        <th className="min-w-[230px] border-b border-r border-slate-200 px-3 py-2.5">
                          Business Name
                        </th>
                        <th className="min-w-[165px] border-b border-r border-slate-200 px-3 py-2.5">
                          Contact Number
                        </th>
                        <th className="min-w-[190px] border-b border-r border-slate-200 px-3 py-2.5">
                          Website
                        </th>
                        <th className="w-36 border-b border-r border-slate-200 px-2.5 py-2.5">
                          Status 1
                        </th>
                        <th className="w-32 border-b border-r border-slate-200 px-2.5 py-2.5">
                          Status 2
                        </th>
                        <th className="w-36 border-b border-r border-slate-200 px-2.5 py-2.5">
                          Owner
                        </th>
                        <th className="min-w-[210px] border-b border-r border-slate-200 px-3 py-2.5">
                          Outreach Notes
                        </th>
                        <th className="w-24 border-b border-r border-slate-200 px-2.5 py-2.5 text-right">
                          Payout
                        </th>
                        <th className="w-10 border-b border-slate-200 px-2 py-2.5 text-center">
                          <span className="sr-only">Delete</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {filteredRows.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="px-6 py-14 text-center">
                            <p className="text-sm font-semibold text-slate-800">
                              {activeSheet.rows.length === 0
                                ? `No businesses loaded yet for ${activeWorkbook.name}`
                                : 'No matching business rows'}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {activeSheet.rows.length === 0
                                ? `Upload your ${activeWorkbook.name} CSV directory or add rows manually to get started.`
                                : 'Adjust your search or status filters to see rows.'}
                            </p>
                            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                              {activeSheet.rows.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSearchQuery('');
                                    setStatus1Filter('All');
                                    setStatus2Filter('All');
                                    setOwnerFilter('All');
                                  }}
                                  className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  Clear Filters
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => csvInputRef.current?.click()}
                                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                              >
                                <Upload className="h-3.5 w-3.5 text-slate-500" />
                                Upload CSV
                              </button>
                              <button
                                type="button"
                                onClick={handleAddRow}
                                className="inline-flex items-center gap-1.5 rounded-md bg-[#1D6F42] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#175935]"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                Add Row
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : (
                        filteredRows.map((row, idx) => {
                          const safeHref = getSafeWebsiteHref(row.website);
                          const completed = isRowCompleted(row);
                          return (
                            <tr
                              key={row.id}
                              className="transition-colors hover:bg-emerald-50/30"
                            >
                              <td className="border-r border-slate-200 bg-slate-50/70 px-2 py-2 text-center font-mono text-[11px] tabular-nums text-slate-400">
                                {idx + 1}
                              </td>

                              <td className="border-r border-slate-200 p-0">
                                <input
                                  type="text"
                                  aria-label="Business name"
                                  value={row.businessName}
                                  onChange={(e) =>
                                    updateRowField(
                                      activeWorkbook.id,
                                      activeSheet.id,
                                      row.id,
                                      'businessName',
                                      e.target.value
                                    )
                                  }
                                  className="h-9 w-full bg-transparent px-3 font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#1D6F42]"
                                />
                              </td>

                              <td className="border-r border-slate-200 p-0">
                                <input
                                  type="text"
                                  aria-label="Contact number"
                                  value={row.contactNumber}
                                  onChange={(e) =>
                                    updateRowField(
                                      activeWorkbook.id,
                                      activeSheet.id,
                                      row.id,
                                      'contactNumber',
                                      e.target.value
                                    )
                                  }
                                  className="h-9 w-full bg-transparent px-3 font-mono text-[11px] text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#1D6F42]"
                                />
                              </td>

                              <td className="border-r border-slate-200 px-2.5 py-0">
                                <div className="flex h-9 items-center gap-1.5">
                                  <input
                                    type="text"
                                    aria-label="Website"
                                    value={row.website}
                                    onChange={(e) =>
                                      updateRowField(
                                        activeWorkbook.id,
                                        activeSheet.id,
                                        row.id,
                                        'website',
                                        e.target.value
                                      )
                                    }
                                    className="min-w-0 flex-1 bg-transparent text-[11px] text-slate-600 focus:bg-white focus:outline-none"
                                  />
                                  {safeHref && (
                                    <a
                                      href={safeHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      title={`Open ${safeHref}`}
                                      className="shrink-0 rounded p-1 text-teal-700 hover:bg-teal-50 hover:text-teal-900"
                                    >
                                      <ExternalLink className="h-3.5 w-3.5" />
                                    </a>
                                  )}
                                </div>
                              </td>

                              <td className="border-r border-slate-200 px-2 py-1">
                                <select
                                  aria-label="Status 1"
                                  value={row.status1}
                                  onChange={(e) => {
                                    const next = e.target.value as Status1;
                                    updateRowField(
                                      activeWorkbook.id,
                                      activeSheet.id,
                                      row.id,
                                      'status1',
                                      next
                                    );
                                    if (next === 'Completed') {
                                      notify(
                                        `${row.businessName} marked Completed (+₹5,000 synced).`,
                                        'success'
                                      );
                                    }
                                  }}
                                  className={`w-full rounded border px-1.5 py-1 text-[11px] font-semibold focus:outline-none focus:ring-2 focus:ring-[#1D6F42] ${STATUS1_STYLE[row.status1]}`}
                                >
                                  {STATUS1_OPTIONS.map((st) => (
                                    <option key={st} value={st} className="bg-white text-slate-900">
                                      {st}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              <td className="border-r border-slate-200 px-2 py-1">
                                <select
                                  aria-label="Status 2"
                                  value={row.status2}
                                  onChange={(e) => {
                                    const next = e.target.value as Status2;
                                    updateRowField(
                                      activeWorkbook.id,
                                      activeSheet.id,
                                      row.id,
                                      'status2',
                                      next
                                    );
                                    if (next === 'Completed' && row.status1 !== 'Completed') {
                                      notify(
                                        `${row.businessName} marked Completed (+₹5,000 synced).`,
                                        'success'
                                      );
                                    }
                                  }}
                                  className={`w-full rounded border px-1.5 py-1 text-[11px] font-medium focus:outline-none focus:ring-2 focus:ring-[#1D6F42] ${STATUS2_STYLE[row.status2] || STATUS2_STYLE['']}`}
                                >
                                  {STATUS2_OPTIONS.map((st) => (
                                    <option
                                      key={st || 'blank'}
                                      value={st}
                                      className="bg-white text-slate-900"
                                    >
                                      {st || '—'}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              <td className="border-r border-slate-200 px-2 py-1">
                                <select
                                  aria-label="Assigned owner"
                                  value={row.owner}
                                  onChange={(e) =>
                                    updateRowField(
                                      activeWorkbook.id,
                                      activeSheet.id,
                                      row.id,
                                      'owner',
                                      e.target.value
                                    )
                                  }
                                  className="w-full rounded border border-transparent bg-transparent px-1 py-1 text-[11px] font-medium text-slate-700 hover:border-slate-300 focus:border-[#1D6F42] focus:bg-white focus:outline-none"
                                >
                                  {allOwners.map((ow) => (
                                    <option key={ow} value={ow}>
                                      {ow}
                                    </option>
                                  ))}
                                </select>
                              </td>

                              <td className="border-r border-slate-200 p-0">
                                {editingNoteId === row.id ? (
                                  <input
                                    type="text"
                                    autoFocus
                                    aria-label="Edit outreach notes"
                                    value={row.notes}
                                    onChange={(e) =>
                                      updateRowField(
                                        activeWorkbook.id,
                                        activeSheet.id,
                                        row.id,
                                        'notes',
                                        e.target.value
                                      )
                                    }
                                    onBlur={() => setEditingNoteId(null)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') setEditingNoteId(null);
                                    }}
                                    className="h-9 w-full bg-white px-3 text-slate-900 outline-none ring-2 ring-inset ring-[#1D6F42]"
                                  />
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setEditingNoteId(row.id)}
                                    title={row.notes || 'Click to add note'}
                                    className="flex h-9 w-full items-center px-3 text-left text-slate-600 hover:bg-white"
                                  >
                                    <span className="truncate">
                                      {row.notes || (
                                        <span className="text-slate-300">Add note...</span>
                                      )}
                                    </span>
                                  </button>
                                )}
                              </td>

                              <td className="border-r border-slate-200 px-2.5 py-2 text-right font-mono tabular-nums">
                                {completed ? (
                                  <span className="font-semibold text-emerald-700">₹5,000</span>
                                ) : (
                                  <span className="text-slate-300">—</span>
                                )}
                              </td>

                              <td className="px-1.5 py-1.5 text-center">
                                <button
                                  type="button"
                                  aria-label={`Delete ${row.businessName}`}
                                  onClick={() => handleDeleteRow(row.id)}
                                  className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Excel Bottom Sheet Tabs */}
                <div className="flex flex-col justify-between gap-3 border-t border-slate-300 bg-slate-100 px-3 py-2 sm:flex-row sm:items-center">
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
                    {activeWorkbook.sheets.map((sh) => {
                      const selected = sh.id === activeSheet.id;
                      const compCount = sh.rows.filter(isRowCompleted).length;
                      return (
                        <button
                          key={sh.id}
                          type="button"
                          onClick={() => setActiveSheetId(sh.id)}
                          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-b-md border px-3 py-1.5 text-xs font-semibold transition-colors ${
                            selected
                              ? 'border-t-2 border-slate-300 border-t-[#1D6F42] bg-white text-[#1D6F42]'
                              : 'border-transparent bg-slate-200/70 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                          }`}
                        >
                          {sh.name}
                          <span className="font-mono text-[10px] tabular-nums text-slate-400">
                            {sh.rows.length}
                            {compCount > 0 ? ` (${compCount})` : ''}
                          </span>
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setNewSheetModal(true)}
                      title="Add new sheet tab"
                      className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Sheet
                    </button>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 text-[11px] font-medium text-slate-600">
                    <span className="tabular-nums">
                      Showing {filteredRows.length} of {activeSheet.rows.length}
                    </span>
                    <span className="font-mono font-semibold tabular-nums text-emerald-800">
                      Sheet Payout:{' '}
                      {formatINR(
                        activeSheet.rows.filter(isRowCompleted).length * PAYOUT_PER_CLIENT_INR
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-VIEW 2: INR PAYROLL CALCULATOR */}
            {empSubView === 'payroll' && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-6 rounded-lg border border-slate-200 bg-white p-6 sm:p-7 lg:col-span-7">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Payout Parameters
                      </h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Fixed at ₹5,000 per completed client synced across every country workbook.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportPayrollCsv}
                      className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Download className="h-3.5 w-3.5 text-slate-500" />
                      Export Payroll CSV
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Country Workbook</span>
                      <select
                        value={payrollScopeWb}
                        onChange={(e) => setPayrollScopeWb(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                      >
                        <option value="all">All Country Workbooks</option>
                        {workbooks.map((wb) => (
                          <option key={wb.id} value={wb.id}>
                            {wb.name}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Employee Filter</span>
                      <select
                        value={payrollScopeOwner}
                        onChange={(e) => setPayrollScopeOwner(e.target.value)}
                        className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                      >
                        <option value="all">All Employees (Team Total)</option>
                        {allOwners.map((ow) => (
                          <option key={ow} value={ow}>
                            {ow}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="rounded-md border border-emerald-200 bg-emerald-50/60 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-emerald-900">
                          Synced Completed Clients (from sheets)
                        </p>
                        <p className="mt-0.5 text-xs text-emerald-800/80">
                          Plus {payrollCalc.approvedPipeline} approved client
                          {payrollCalc.approvedPipeline === 1 ? '' : 's'} currently in pipeline
                        </p>
                      </div>
                      <p className="font-mono text-2xl font-bold tabular-nums text-emerald-900">
                        {payrollCalc.syncedCompleted}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="sim-clients-input"
                          className="text-xs font-semibold text-slate-700"
                        >
                          Simulated Additional Clients
                        </label>
                        <span className="font-mono text-xs tabular-nums text-teal-800">
                          +{formatINR(payrollCalc.simulatedBase)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center gap-4">
                        <input
                          type="range"
                          min={0}
                          max={30}
                          value={simClients}
                          onChange={(e) => setSimClients(parseInt(e.target.value, 10) || 0)}
                          className="flex-1 accent-teal-700"
                        />
                        <input
                          id="sim-clients-input"
                          type="number"
                          min={0}
                          max={500}
                          value={simClients}
                          onChange={(e) =>
                            setSimClients(Math.max(0, parseInt(e.target.value, 10) || 0))
                          }
                          className="w-20 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-right font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <label className="block">
                        <span className="text-xs font-semibold text-slate-700">
                          Bonus / Incentive (INR)
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={bonusInr}
                          onChange={(e) =>
                            setBonusInr(Math.max(0, parseInt(e.target.value, 10) || 0))
                          }
                          className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </label>

                      <label className="block">
                        <span className="text-xs font-semibold text-slate-700">
                          Deductions / Advances (INR)
                        </span>
                        <input
                          type="number"
                          min={0}
                          step={500}
                          value={deductionsInr}
                          onChange={(e) =>
                            setDeductionsInr(Math.max(0, parseInt(e.target.value, 10) || 0))
                          }
                          className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <div className="space-y-6 lg:col-span-5">
                  <div className="rounded-lg border border-slate-200 bg-slate-900 p-6 text-white sm:p-7">
                    <p className="text-xs font-medium text-teal-300">
                      Projected Total Payable · INR
                    </p>
                    <p className="mt-2 font-mono text-4xl font-bold tabular-nums tracking-tight text-white">
                      {formatINR(payrollCalc.projectedNet)}
                    </p>
                    <p className="mt-1.5 text-xs text-slate-400">
                      Confirmed payable now: {formatINR(payrollCalc.confirmedNet)}
                    </p>

                    <dl className="mt-6 space-y-2.5 border-t border-white/15 pt-5 text-sm">
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-300">
                          Synced ({payrollCalc.syncedCompleted} × ₹5,000)
                        </dt>
                        <dd className="font-mono tabular-nums text-white">
                          {formatINR(payrollCalc.confirmedBase)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-300">
                          Simulated ({Math.max(0, simClients)} × ₹5,000)
                        </dt>
                        <dd className="font-mono tabular-nums text-teal-300">
                          +{formatINR(payrollCalc.simulatedBase)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-300">Bonus</dt>
                        <dd className="font-mono tabular-nums text-white">
                          +{formatINR(Math.max(0, bonusInr))}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between">
                        <dt className="text-slate-300">Deductions</dt>
                        <dd className="font-mono tabular-nums text-red-300">
                          −{formatINR(Math.max(0, deductionsInr))}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-white">
                    <div className="border-b border-slate-100 px-5 py-3.5">
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Completed Breakdown by Country
                      </h3>
                    </div>
                    <div className="divide-y divide-slate-100 text-xs">
                      {payrollCalc.breakdownByWorkbook.map((b) => (
                        <div key={b.id} className="flex items-center justify-between px-5 py-3">
                          <div>
                            <p className="font-semibold text-slate-800">{b.name}</p>
                            <p className="text-slate-500">{b.country}</p>
                          </div>
                          <div className="text-right font-mono tabular-nums">
                            <p className="font-semibold text-slate-900">{formatINR(b.amount)}</p>
                            <p className="text-slate-500">
                              {b.completed} client{b.completed === 1 ? '' : 's'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================ */}
        {/* TAB: ADMIN COMMAND CENTER                                        */}
        {/* ================================================================ */}
        {activeTab === 'admin' && role === 'admin' && (
          <div className="space-y-8">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium text-teal-700">
                  Admin Command Center · Executive Oversight
                </p>
                <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
                  Global Operations & INR Liability
                </h1>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleExportAdminSummaryCsv}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5 text-slate-500" />
                  Export Summary CSV
                </button>
                <button
                  type="button"
                  onClick={() => setResetModalOpen(true)}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Data
                </button>
              </div>
            </div>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-medium">Country Workbooks</span>
                  <FileSpreadsheet className="h-4 w-4 text-slate-400" />
                </div>
                <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-slate-900">
                  {globalTotals.workbooks}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {globalTotals.totalSheets} active sheet tabs
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-medium">Total Businesses</span>
                  <Building2 className="h-4 w-4 text-slate-400" />
                </div>
                <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-slate-900">
                  {globalTotals.prospects}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {globalTotals.inProgress + globalTotals.approved} active in pipeline
                </p>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-6">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-medium">Completed Clients</span>
                  <Check className="h-4 w-4 text-emerald-600" />
                </div>
                <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-emerald-700">
                  {globalTotals.completed}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {globalTotals.prospects > 0
                    ? `${Math.round((globalTotals.completed / globalTotals.prospects) * 100)}% conversion rate`
                    : '0% conversion rate'}
                </p>
              </div>

              <div className="rounded-lg border border-slate-900 bg-slate-900 p-6 text-white">
                <div className="flex items-center justify-between text-slate-300">
                  <span className="text-xs font-medium">Total INR Liability</span>
                  <Users className="h-4 w-4 text-teal-400" />
                </div>
                <p className="mt-3 font-mono text-3xl font-bold tabular-nums text-white">
                  {formatINR(globalTotals.liabilityInr)}
                </p>
                <p className="mt-1 text-xs text-slate-400">
                  Computed at ₹5,000 / completed client
                </p>
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Country-Wise Workbook Summary
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Jump straight into any country Excel workbook to audit or edit business rows.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-6 py-3">Excel Workbook</th>
                      <th className="px-4 py-3">Country / Category</th>
                      <th className="px-3 py-3 text-right">Businesses</th>
                      <th className="px-3 py-3 text-right">With Website</th>
                      <th className="px-3 py-3 text-right">In Progress</th>
                      <th className="px-3 py-3 text-right">Approved</th>
                      <th className="px-3 py-3 text-right">Completed</th>
                      <th className="px-4 py-3 text-right">INR Liability</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {workbooks.map((wb) => {
                      const st = getWorkbookStats(wb);
                      return (
                        <tr key={wb.id} className="hover:bg-slate-50/70">
                          <td className="px-6 py-3.5 font-semibold text-slate-900">{wb.name}</td>
                          <td className="px-4 py-3.5 text-xs text-slate-600">
                            {wb.country} · {wb.segment}
                          </td>
                          <td className="px-3 py-3.5 text-right font-mono tabular-nums text-slate-700">
                            {st.total}
                          </td>
                          <td className="px-3 py-3.5 text-right font-mono tabular-nums text-slate-700">
                            {st.withWebsite}
                          </td>
                          <td className="px-3 py-3.5 text-right font-mono tabular-nums text-amber-700">
                            {st.inProgress}
                          </td>
                          <td className="px-3 py-3.5 text-right font-mono tabular-nums text-blue-700">
                            {st.approved}
                          </td>
                          <td className="px-3 py-3.5 text-right font-mono font-semibold tabular-nums text-emerald-700">
                            {st.completed}
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                            {formatINR(st.liabilityInr)}
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => openWorkbook(wb.id)}
                              className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:border-[#1D6F42] hover:text-[#1D6F42]"
                            >
                              Open Excel
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-slate-200 bg-slate-50 text-xs font-bold text-slate-900">
                      <td className="px-6 py-3.5" colSpan={2}>
                        Total Across All Countries
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                        {globalTotals.prospects}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                        {workbooks.reduce((s, wb) => s + getWorkbookStats(wb).withWebsite, 0)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                        {globalTotals.inProgress}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums">
                        {globalTotals.approved}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono tabular-nums text-emerald-700">
                        {globalTotals.completed}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-teal-800">
                        {formatINR(globalTotals.liabilityInr)}
                      </td>
                      <td className="px-6 py-3.5" />
                    </tr>
                  </tfoot>
                </table>
              </div>
            </section>

            <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-6 py-4">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Employee Assignment & Payout Summary
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Ownership totals and confirmed INR payouts owed across all country sheets.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="px-6 py-3">Employee Owner</th>
                      <th className="px-4 py-3 text-right">Assigned Rows</th>
                      <th className="px-4 py-3 text-right">Active Pipeline</th>
                      <th className="px-4 py-3 text-right">Completed</th>
                      <th className="px-6 py-3 text-right">Owed Payout (INR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {employeeStats.map((emp) => (
                      <tr key={emp.owner} className="hover:bg-slate-50/70">
                        <td className="px-6 py-3 font-medium text-slate-900">{emp.owner}</td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                          {emp.total}
                        </td>
                        <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700">
                          {emp.active}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-emerald-700">
                          {emp.completed}
                        </td>
                        <td className="px-6 py-3 text-right font-mono font-semibold tabular-nums text-slate-900">
                          {formatINR(emp.completed * PAYOUT_PER_CLIENT_INR)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>

      <footer className="mt-16 border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <span>NexusVett Network · Global Video Data Collection Partnership</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveTab('work')}
              className="hover:text-slate-900"
            >
              About the Work
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('about')}
              className="hover:text-slate-900"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('more')}
              className="hover:text-slate-900"
            >
              More
            </button>
            <button
              type="button"
              onClick={() => setShowEntry(true)}
              className="hover:text-slate-900"
            >
              Welcome Screen
            </button>
          </div>
        </div>
      </footer>

      {/* ================================================================== */}
      {/* MODAL: PASSWORD / PASS KEY SECURITY GATE                           */}
      {/* ================================================================== */}
      {authModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
          onClick={() => setAuthModal(null)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-teal-700">
                  {authModal === 'admin' ? 'Restricted Oversight' : 'Protected Workspace'}
                </p>
                <h2
                  id="auth-modal-title"
                  className="mt-1 font-display text-xl font-bold text-slate-900"
                >
                  {authModal === 'admin' ? 'Admin Pass Key' : 'Employee Login'}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setAuthModal(null)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-sm text-slate-600">
              {authModal === 'admin'
                ? 'Enter the Admin Pass Key to unlock global KPIs, country-wise summaries, and data reset controls.'
                : 'Enter the Employee Key to access country Excel directories and the INR Payroll Calculator.'}
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">
                  {authModal === 'admin' ? 'Pass Key' : 'Employee Key'}
                </span>
                <div className="relative mt-1.5">
                  <input
                    type={showPass ? 'text' : 'password'}
                    autoFocus
                    value={passInput}
                    onChange={(e) => {
                      setPassInput(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    placeholder={authModal === 'admin' ? 'Enter admin pass key' : 'Enter employee key'}
                    className="w-full rounded-md border border-slate-300 bg-white py-2.5 pl-3.5 pr-10 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                  />
                  <button
                    type="button"
                    aria-label={showPass ? 'Hide key' : 'Show key'}
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </label>

              {authError && (
                <p role="alert" className="text-xs font-medium text-red-600">
                  {authError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setAuthModal(null)}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-teal-700 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  {authModal === 'admin' ? 'Unlock Admin' : 'Unlock Portal'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: CREATE NEW COUNTRY WORKBOOK                                 */}
      {/* ================================================================== */}
      {newWbModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-wb-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
          onClick={() => setNewWbModal(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl sm:p-7"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="new-wb-title" className="font-display text-xl font-bold text-slate-900">
                Create Country Excel Sheet
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setNewWbModal(false)}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkbook} className="mt-5 space-y-4">
              <label className="block">
                <span className="text-xs font-semibold text-slate-700">Country / State / Place Name</span>
                <input
                  type="text"
                  required
                  autoFocus
                  value={newWbName}
                  onChange={(e) => setNewWbName(e.target.value)}
                  placeholder="e.g., Jamaica, Philippines, Texas"
                  className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D6F42] focus:outline-none"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">Country / Region</span>
                  <input
                    type="text"
                    required
                    value={newWbCountry}
                    onChange={(e) => setNewWbCountry(e.target.value)}
                    placeholder="e.g., Jamaica"
                    className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D6F42] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">Category</span>
                  <input
                    type="text"
                    value={newWbSegment}
                    onChange={(e) => setNewWbSegment(e.target.value)}
                    placeholder="Business Directory"
                    className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D6F42] focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-xs font-semibold text-slate-700">First Sheet Tab Name</span>
                <input
                  type="text"
                  value={newWbSheet}
                  onChange={(e) => setNewWbSheet(e.target.value)}
                  placeholder="Primary Directory"
                  className="mt-1.5 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D6F42] focus:outline-none"
                />
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setNewWbModal(false)}
                  className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-[#1D6F42] px-5 py-2 text-xs font-semibold text-white hover:bg-[#175935]"
                >
                  Create Excel File
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: ADD SHEET TAB                                               */}
      {/* ================================================================== */}
      {newSheetModal && activeWorkbook && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-sheet-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
          onClick={() => setNewSheetModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="new-sheet-title" className="font-display text-lg font-bold text-slate-900">
              Add Sheet Tab
            </h2>
            <p className="mt-1 text-xs text-slate-500">Inside {activeWorkbook.name}</p>
            <form onSubmit={handleCreateSheetTab} className="mt-4 space-y-4">
              <input
                type="text"
                required
                autoFocus
                value={newSheetName}
                onChange={(e) => setNewSheetName(e.target.value)}
                placeholder="e.g., Follow-up Batch"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1D6F42] focus:outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setNewSheetModal(false)}
                  className="rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-md bg-[#1D6F42] px-4 py-2 text-xs font-semibold text-white hover:bg-[#175935]"
                >
                  Add Sheet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODAL: RESET CONFIRMATION                                          */}
      {/* ================================================================== */}
      {resetModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
          onClick={() => setResetModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="reset-modal-title" className="font-display text-lg font-bold text-slate-900">
              Reset Workspace Data?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              This will reload the original Venezuela (100), South Africa (100), and Perth (100)
              business directories plus an empty Jamaica workbook, clearing all local edits and
              custom sheets.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setResetModalOpen(false)}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleResetData}
                className="rounded-md bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm flex-col gap-2"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-md border px-4 py-2.5 text-xs font-medium shadow-md ${
                t.tone === 'success'
                  ? 'border-emerald-200 bg-emerald-900 text-white'
                  : t.tone === 'error'
                    ? 'border-red-200 bg-red-900 text-white'
                    : 'border-slate-700 bg-slate-900 text-white'
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
