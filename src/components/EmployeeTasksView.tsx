import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  Calendar,
  CheckCircle2,
  CheckSquare,
  Clock,
  FolderKanban,
  LayoutGrid,
  List,
  Mail,
  Phone,
  Plus,
  Search,
  Square,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  Client,
  StaffUser,
  TaskPriority,
  WorkChecklistItem,
  WorkItem,
  WorkStatus,
} from '../types/crm';
import { addDaysISO, isOverdueDate, todayISO } from '../utils/crmHelpers';

type ViewMode = 'board' | 'table' | 'employee';
type Department = 'PRO' | 'Accounts' | 'Sales' | 'Support' | 'Admin';

const DEPARTMENTS: Department[] = ['PRO', 'Accounts', 'Sales', 'Support', 'Admin'];
const COLUMNS: WorkStatus[] = ['To Do', 'In Progress', 'Review', 'Done'];
const PRIORITIES: TaskPriority[] = ['Urgent', 'High', 'Normal', 'Low'];

const STATUS_META: Record<WorkStatus, { bar: string; badge: string; dot: string }> = {
  'To Do': {
    bar: 'from-slate-400 to-slate-500',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200',
    dot: 'bg-slate-400',
  },
  'In Progress': {
    bar: 'from-blue-500 to-indigo-600',
    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300',
    dot: 'bg-blue-500',
  },
  Review: {
    bar: 'from-amber-400 to-orange-500',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  Done: {
    bar: 'from-emerald-500 to-teal-600',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
};

const PRIORITY_STYLE: Record<TaskPriority, string> = {
  Urgent: 'bg-rose-100 text-rose-700 ring-1 ring-rose-300/60 dark:bg-rose-950/70 dark:text-rose-300 dark:ring-rose-800/50',
  High: 'bg-amber-100 text-amber-700 ring-1 ring-amber-300/60 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-800/50',
  Normal: 'bg-blue-50 text-blue-700 ring-1 ring-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800/50',
  Low: 'bg-slate-100 text-slate-600 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700',
};

const AVATAR_GRADIENTS = [
  'from-[#101742] to-[#27388a]',
  'from-[#b91c28] to-[#D31D28]',
  'from-emerald-600 to-teal-700',
  'from-indigo-600 to-violet-700',
  'from-sky-600 to-blue-700',
  'from-amber-600 to-orange-700',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAvatarGradient(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) | 0;
  }
  return AVATAR_GRADIENTS[Math.abs(hash) % AVATAR_GRADIENTS.length];
}

function getDueBadge(dueDate: string, status: WorkStatus): { label: string; cls: string } {
  if (!dueDate) return { label: 'No date', cls: 'text-slate-400' };
  if (status === 'Done') return { label: dueDate, cls: 'text-emerald-600 dark:text-emerald-400' };
  if (isOverdueDate(dueDate)) {
    return {
      label: `Overdue · ${dueDate}`,
      cls: 'bg-rose-50 text-rose-600 ring-1 ring-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/50 px-2 py-0.5 rounded-full',
    };
  }
  const soonLimit = addDaysISO(todayISO(), 2);
  if (dueDate <= soonLimit) {
    return {
      label: `Due Soon · ${dueDate}`,
      cls: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/50 px-2 py-0.5 rounded-full',
    };
  }
  return { label: dueDate, cls: 'text-slate-500 dark:text-slate-400' };
}

export interface NewStaffPayload {
  fullName: string;
  username: string;
  email: string;
  role: 'ADMIN' | 'MANAGER' | 'STAFF';
  department: Department;
  jobTitle: string;
  phone: string;
}

interface EmployeeTasksViewProps {
  items: WorkItem[];
  clients: Client[];
  staff: StaffUser[];
  onAdd: (item: Omit<WorkItem, 'id'>) => void;
  onUpdate: (item: WorkItem) => void;
  onMove: (id: string, status: WorkStatus) => void;
  onDelete: (id: string) => void;
  onAddStaff: (staff: NewStaffPayload) => void;
}

export const EmployeeTasksView: React.FC<EmployeeTasksViewProps> = ({
  items,
  clients,
  staff,
  onAdd,
  onUpdate,
  onMove,
  onDelete,
  onAddStaff,
}) => {
  const moduleItems = useMemo(() => items.filter((i) => i.module === 'employee-tasks'), [items]);

  // UI View & Filter states
  const [viewMode, setViewMode] = useState<ViewMode>('board');
  const [search, setSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);

  // Drag & Drop state
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<WorkStatus | null>(null);

  // Modals & Detail Drawer
  const [showAddEmployee, setShowAddEmployee] = useState(false);
  const [showNewTask, setShowNewTask] = useState(false);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Add Employee form state
  const [empName, setEmpName] = useState('');
  const [empJobTitle, setEmpJobTitle] = useState('');
  const [empDept, setEmpDept] = useState<Department>('PRO');
  const [empRole, setEmpRole] = useState<'ADMIN' | 'MANAGER' | 'STAFF'>('STAFF');
  const [empEmail, setEmpEmail] = useState('');
  const [empPhone, setEmpPhone] = useState('');
  const [empError, setEmpError] = useState('');

  // New Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskOwner, setTaskOwner] = useState(staff[0]?.fullName ?? '');
  const [taskDept, setTaskDept] = useState<Department>('PRO');
  const [taskClient, setTaskClient] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Normal');
  const [taskDue, setTaskDue] = useState(() => addDaysISO(todayISO(), 5));
  const [taskDesc, setTaskDesc] = useState('');

  // Drawer checklist input
  const [newCheckText, setNewCheckText] = useState('');

  const selectedTask = useMemo(
    () => moduleItems.find((i) => i.id === selectedTaskId) ?? null,
    [moduleItems, selectedTaskId]
  );

  // Combine staff roster with any legacy owners in tasks
  const rosterStats = useMemo(() => {
    const names = Array.from(new Set([...staff.map((s) => s.fullName), ...moduleItems.map((i) => i.owner).filter(Boolean)]));
    return names.map((name) => {
      const profile = staff.find((s) => s.fullName === name);
      const assigned = moduleItems.filter((i) => i.owner === name);
      const done = assigned.filter((i) => i.status === 'Done').length;
      const overdue = assigned.filter((i) => i.status !== 'Done' && isOverdueDate(i.dueDate)).length;
      const active = assigned.length - done;
      const pct = assigned.length > 0 ? Math.round((done / assigned.length) * 100) : 0;
      return {
        name,
        profile,
        total: assigned.length,
        active,
        done,
        overdue,
        pct,
        tasks: assigned,
      };
    });
  }, [staff, moduleItems]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return moduleItems.filter((i) => {
      if (q && !i.title.toLowerCase().includes(q) && !i.clientName.toLowerCase().includes(q) && !i.owner.toLowerCase().includes(q)) {
        return false;
      }
      if (ownerFilter !== 'all' && i.owner !== ownerFilter) return false;
      if (deptFilter !== 'all' && i.tag !== deptFilter) return false;
      if (priorityFilter !== 'all' && i.priority !== priorityFilter) return false;
      if (overdueOnly && (i.status === 'Done' || !isOverdueDate(i.dueDate))) return false;
      return true;
    });
  }, [moduleItems, search, ownerFilter, deptFilter, priorityFilter, overdueOnly]);

  // Global KPIs
  const totalTasks = moduleItems.length;
  const inProgressCount = moduleItems.filter((i) => i.status === 'In Progress' || i.status === 'Review').length;
  const doneCount = moduleItems.filter((i) => i.status === 'Done').length;
  const overdueCount = moduleItems.filter((i) => i.status !== 'Done' && isOverdueDate(i.dueDate)).length;
  const completionRate = totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0;

  const openNewTaskModal = (presetOwner?: string) => {
    setTaskOwner(presetOwner || (ownerFilter !== 'all' ? ownerFilter : staff[0]?.fullName ?? ''));
    setTaskTitle('');
    setTaskClient('');
    setTaskDept('PRO');
    setTaskPriority('Normal');
    setTaskDue(addDaysISO(todayISO(), 5));
    setTaskDesc('');
    setShowNewTask(true);
  };

  const handleCreateEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = empName.trim();
    const cleanEmail = empEmail.trim().toLowerCase();
    if (!cleanName) {
      setEmpError('Employee full name is required.');
      return;
    }
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setEmpError('Please enter a valid work email address.');
      return;
    }
    if (staff.some((s) => s.email.toLowerCase() === cleanEmail)) {
      setEmpError('An employee with this email already exists.');
      return;
    }
    const baseUsername = cleanName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '') || 'staff';
    const uniqueUsername = staff.some((s) => s.username.toLowerCase() === baseUsername)
      ? `${baseUsername}.${Math.floor(10 + Math.random() * 89)}`
      : baseUsername;

    onAddStaff({
      fullName: cleanName,
      username: uniqueUsername,
      email: cleanEmail,
      role: empRole,
      department: empDept,
      jobTitle: empJobTitle.trim() || `${empDept} Specialist`,
      phone: empPhone.trim(),
    });

    setOwnerFilter(cleanName);
    setTaskOwner(cleanName);
    setEmpName('');
    setEmpJobTitle('');
    setEmpEmail('');
    setEmpPhone('');
    setEmpError('');
    setShowAddEmployee(false);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onAdd({
      module: 'employee-tasks',
      title: taskTitle.trim(),
      owner: taskOwner || staff[0]?.fullName || 'Unassigned',
      clientName: taskClient,
      tag: taskDept,
      dueDate: taskDue,
      priority: taskPriority,
      status: 'To Do',
      value: 0,
      description: taskDesc.trim() || undefined,
      checklist: [],
      createdAt: todayISO(),
    });
    setShowNewTask(false);
  };

  const handleToggleChecklist = (task: WorkItem, itemId: string) => {
    const nextList = (task.checklist ?? []).map((c) => (c.id === itemId ? { ...c, done: !c.done } : c));
    onUpdate({ ...task, checklist: nextList });
  };

  const handleAddChecklistItem = (task: WorkItem) => {
    const text = newCheckText.trim();
    if (!text) return;
    const nextItem: WorkChecklistItem = { id: `chk-${Date.now()}`, text, done: false };
    onUpdate({ ...task, checklist: [...(task.checklist ?? []), nextItem] });
    setNewCheckText('');
  };

  const handleDeleteChecklistItem = (task: WorkItem, itemId: string) => {
    onUpdate({ ...task, checklist: (task.checklist ?? []).filter((c) => c.id !== itemId) });
  };

  const inputCls =
    'w-full rounded-xl border px-3 py-2 text-xs font-semibold outline-none transition focus:border-[#1b2566] dark:focus:border-blue-400';
  const inputStyle = { borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' };

  return (
    <div className="space-y-5">
      {/* Executive Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[24px] font-extrabold tracking-tight">Employee Tasks &amp; Team Operations</h1>
            <span className="rounded-full bg-[#101742]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#101742] dark:bg-blue-500/20 dark:text-blue-300">
              {staff.length} Staff
            </span>
          </div>
          <p className="mt-0.5 text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Manage staff members, balance workloads across departments, and track deliverables dynamically
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEmpError('');
              setShowAddEmployee(true);
            }}
            className="inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold shadow-xs transition hover:-translate-y-0.5 hover:bg-slate-50 dark:hover:bg-slate-800/80"
            style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
          >
            <UserPlus size={15} className="text-[#1b2566] dark:text-blue-400" />
            Add Employee
          </button>
          <button
            type="button"
            onClick={() => openNewTaskModal()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#101742] to-[#1b2566] px-4 py-2.5 text-xs font-bold text-white shadow-[0_6px_16px_-4px_rgba(16,23,66,0.45)] transition hover:-translate-y-0.5 hover:brightness-110"
          >
            <Plus size={15} />
            New Task
          </button>
        </div>
      </div>

      {/* KPI Overview */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Total Tasks
            </span>
            <span className="grid size-8 place-items-center rounded-xl bg-indigo-50 text-[#1b2566] dark:bg-indigo-950/60 dark:text-indigo-300">
              <FolderKanban size={16} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl">{totalTasks}</div>
          <div className="mt-1 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            Across {rosterStats.length} team members
          </div>
        </div>

        <div className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              In Progress
            </span>
            <span className="grid size-8 place-items-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-300">
              <Clock size={16} />
            </span>
          </div>
          <div className="mt-2 text-2xl font-extrabold tabular-nums text-blue-600 dark:text-blue-400 sm:text-3xl">
            {inProgressCount}
          </div>
          <div className="mt-1 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            Active execution &amp; review
          </div>
        </div>

        <div className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Completion Rate
            </span>
            <span className="grid size-8 place-items-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
              <CheckCircle2 size={16} />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tabular-nums text-emerald-600 dark:text-emerald-400 sm:text-3xl">
              {completionRate}%
            </span>
            <span className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
              ({doneCount}/{totalTasks})
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-300"
              style={{ width: `${completionRate}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOverdueOnly((v) => !v)}
          className={`crm-card hover-lift rounded-2xl p-4 text-left transition sm:p-5 ${
            overdueOnly ? 'ring-2 ring-[#D31D28]' : ''
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Overdue Alerts
            </span>
            <span className="grid size-8 place-items-center rounded-xl bg-rose-50 text-[#D31D28] dark:bg-rose-950/60 dark:text-rose-400">
              <AlertTriangle size={16} />
            </span>
          </div>
          <div
            className={`mt-2 text-2xl font-extrabold tabular-nums sm:text-3xl ${
              overdueCount > 0 ? 'text-[#D31D28] dark:text-rose-400' : ''
            }`}
          >
            {overdueCount}
          </div>
          <div className="mt-1 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            {overdueOnly ? 'Showing overdue only (click to reset)' : 'Click to filter overdue tasks'}
          </div>
        </button>
      </div>

      {/* Interactive Team Roster Strip */}
      <div className="crm-card rounded-2xl p-3.5">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            <Users size={14} />
            <span>Team Roster &amp; Live Workload</span>
          </div>
          {ownerFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setOwnerFilter('all')}
              className="text-[11px] font-bold text-[#D31D28] hover:underline"
            >
              Clear employee filter
            </button>
          )}
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setOwnerFilter('all')}
            className={`flex shrink-0 items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition ${
              ownerFilter === 'all'
                ? 'border-[#101742] bg-[#101742] text-white shadow-sm dark:border-blue-500 dark:bg-blue-600'
                : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
            }`}
            style={ownerFilter === 'all' ? undefined : inputStyle}
          >
            <div
              className={`grid size-8 place-items-center rounded-lg text-xs font-extrabold ${
                ownerFilter === 'all' ? 'bg-white/15 text-white' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
              }`}
            >
              All
            </div>
            <div>
              <div className="text-xs font-extrabold">All Team</div>
              <div className={`text-[10px] font-semibold ${ownerFilter === 'all' ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                {totalTasks} tasks total
              </div>
            </div>
          </button>

          {rosterStats.map((emp) => {
            const isSelected = ownerFilter === emp.name;
            return (
              <button
                key={emp.name}
                type="button"
                onClick={() => setOwnerFilter(isSelected ? 'all' : emp.name)}
                className={`flex min-w-[188px] shrink-0 items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                  isSelected
                    ? 'border-[#1b2566] bg-[#1b2566]/8 ring-2 ring-[#1b2566]/25 dark:border-blue-400 dark:bg-blue-950/50 dark:ring-blue-500/30'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                }`}
                style={isSelected ? { borderColor: '#1b2566' } : inputStyle}
              >
                <div
                  className={`grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-xs font-black text-white shadow-xs ${getAvatarGradient(
                    emp.name
                  )}`}
                >
                  {getInitials(emp.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="truncate text-xs font-extrabold">{emp.name}</span>
                    {emp.overdue > 0 && (
                      <span className="shrink-0 rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-extrabold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        {emp.overdue}!
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                    <span className="truncate">{emp.profile?.department ?? emp.profile?.role ?? 'Staff'}</span>
                    <span>·</span>
                    <span>{emp.active} active</span>
                  </div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all"
                      style={{ width: `${emp.pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => {
              setEmpError('');
              setShowAddEmployee(true);
            }}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-dashed px-3.5 py-2 text-xs font-bold text-[#1b2566] transition hover:bg-slate-50 dark:text-blue-300 dark:hover:bg-slate-800/60"
            style={{ borderColor: 'var(--border-warm)' }}
          >
            <UserPlus size={14} />
            + Add Staff
          </button>
        </div>
      </div>

      {/* Filter & View Switcher Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search task, client, or employee..."
              className="w-56 rounded-xl border py-2 pr-3 pl-8 text-xs font-semibold outline-none focus:border-[#1b2566] sm:w-64"
              style={inputStyle}
            />
          </div>

          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
            style={inputStyle}
          >
            <option value="all">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
            style={inputStyle}
          >
            <option value="all">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        {/* View Switcher */}
        <div
          className="inline-flex items-center gap-1 rounded-xl border p-1"
          style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
        >
          {(
            [
              { id: 'board', label: 'Board', icon: <LayoutGrid size={13} /> },
              { id: 'table', label: 'Table', icon: <List size={13} /> },
              { id: 'employee', label: 'By Employee', icon: <Users size={13} /> },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setViewMode(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                viewMode === tab.id
                  ? 'bg-[#101742] text-white shadow-xs dark:bg-blue-600'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* VIEW 1: DRAG & DROP KANBAN BOARD */}
      {viewMode === 'board' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {COLUMNS.map((col) => {
            const colItems = filteredItems.filter((i) => i.status === col);
            const meta = STATUS_META[col];
            const isDropTarget = dragOverCol === col;
            return (
              <div
                key={col}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverCol !== col) setDragOverCol(col);
                }}
                onDragLeave={() => setDragOverCol(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverCol(null);
                  if (draggedId) {
                    onMove(draggedId, col);
                    setDraggedId(null);
                  }
                }}
                className={`crm-card flex min-h-[340px] flex-col overflow-hidden rounded-2xl transition ${
                  isDropTarget ? 'ring-2 ring-[#1b2566] dark:ring-blue-400' : ''
                }`}
              >
                <div className={`h-1.5 w-full bg-gradient-to-r ${meta.bar}`} />
                <div className="flex items-center justify-between border-b px-4 py-3" style={{ borderColor: 'var(--border-warm)' }}>
                  <div className="flex items-center gap-2">
                    <span className={`size-2 rounded-full ${meta.dot}`} />
                    <span className="text-xs font-extrabold uppercase tracking-wider">{col}</span>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${meta.badge}`}>
                    {colItems.length}
                  </span>
                </div>

                <div className="flex-1 space-y-2.5 p-3">
                  {colItems.length === 0 ? (
                    <div
                      className="grid h-28 place-items-center rounded-xl border border-dashed text-center text-[11px] font-semibold"
                      style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}
                    >
                      Drop a task here or click + New Task
                    </div>
                  ) : (
                    colItems.map((item) => {
                      const due = getDueBadge(item.dueDate, item.status);
                      const checkTotal = item.checklist?.length ?? 0;
                      const checkDone = item.checklist?.filter((c) => c.done).length ?? 0;
                      const nextStatus = COLUMNS[(COLUMNS.indexOf(col) + 1) % COLUMNS.length];

                      return (
                        <div
                          key={item.id}
                          draggable
                          onDragStart={() => setDraggedId(item.id)}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverCol(null);
                          }}
                          onClick={() => setSelectedTaskId(item.id)}
                          className="group cursor-pointer rounded-xl border p-3 shadow-xs transition hover:-translate-y-0.5 hover:border-[#1b2566]/50 hover:shadow-md"
                          style={inputStyle}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${PRIORITY_STYLE[item.priority]}`}>
                              {item.priority}
                            </span>
                            <span className="rounded-md bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                              {item.tag}
                            </span>
                          </div>

                          <div className="mt-2 text-xs font-extrabold leading-snug group-hover:text-[#1b2566] dark:group-hover:text-blue-300">
                            {item.title}
                          </div>

                          {item.clientName && (
                            <div className="mt-1.5 flex items-center gap-1 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                              <Building2 size={11} />
                              <span className="truncate">{item.clientName}</span>
                            </div>
                          )}

                          <div className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2" style={{ borderColor: 'var(--border-warm)' }}>
                            <div className="flex min-w-0 items-center gap-1.5">
                              <span
                                className={`grid size-6 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-[9px] font-black text-white ${getAvatarGradient(
                                  item.owner
                                )}`}
                              >
                                {getInitials(item.owner)}
                              </span>
                              <span className="truncate text-[11px] font-bold">{item.owner}</span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {checkTotal > 0 && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                                  <CheckSquare size={11} />
                                  {checkDone}/{checkTotal}
                                </span>
                              )}
                              <button
                                type="button"
                                title={`Move to ${nextStatus}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onMove(item.id, nextStatus);
                                }}
                                className="rounded-lg border px-1.5 py-1 text-[10px] font-bold transition hover:bg-[#101742] hover:text-white dark:hover:bg-blue-600"
                                style={{ borderColor: 'var(--border-warm)' }}
                              >
                                <ArrowRight size={11} />
                              </button>
                            </div>
                          </div>

                          <div className="mt-2 flex items-center justify-between text-[10px] font-bold">
                            <span className={`inline-flex items-center gap-1 ${due.cls}`}>
                              <Calendar size={10} />
                              {due.label}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* VIEW 2: DATA TABLE */}
      {viewMode === 'table' && (
        <div className="crm-card overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b text-[11px] font-extrabold uppercase tracking-wider" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y" style={{ borderColor: 'var(--border-warm)' }}>
                {filteredItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                      No tasks match your current filters.
                    </td>
                  </tr>
                ) : (
                  filteredItems.map((item) => {
                    const due = getDueBadge(item.dueDate, item.status);
                    return (
                      <tr
                        key={item.id}
                        onClick={() => setSelectedTaskId(item.id)}
                        className="cursor-pointer transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                      >
                        <td className="px-4 py-3 font-extrabold">
                          <div>{item.title}</div>
                          {(item.checklist?.length ?? 0) > 0 && (
                            <div className="mt-0.5 text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                              Checklist: {item.checklist?.filter((c) => c.done).length}/{item.checklist?.length}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`grid size-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br text-[10px] font-black text-white ${getAvatarGradient(
                                item.owner
                              )}`}
                            >
                              {getInitials(item.owner)}
                            </span>
                            <span className="font-bold">{item.owner}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold">{item.tag}</td>
                        <td className="px-4 py-3 font-semibold" style={{ color: 'var(--text-muted)' }}>
                          {item.clientName || 'Internal'}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${PRIORITY_STYLE[item.priority]}`}>
                            {item.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold">
                          <span className={due.cls}>{due.label}</span>
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          <select
                            value={item.status}
                            onChange={(e) => onMove(item.id, e.target.value as WorkStatus)}
                            className="rounded-lg border px-2 py-1 text-[11px] font-bold outline-none"
                            style={inputStyle}
                          >
                            {COLUMNS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={() => onDelete(item.id)}
                            className="rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 dark:hover:bg-rose-950/50"
                            title="Delete Task"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: BY EMPLOYEE WORKLOAD MATRIX */}
      {viewMode === 'employee' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {rosterStats.map((emp) => {
            const empFiltered = filteredItems.filter((i) => i.owner === emp.name);
            return (
              <div key={emp.name} className="crm-card flex flex-col rounded-2xl p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3 border-b pb-3.5" style={{ borderColor: 'var(--border-warm)' }}>
                  <div className="flex items-center gap-3">
                    <div
                      className={`grid size-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br text-sm font-black text-white shadow-sm ${getAvatarGradient(
                        emp.name
                      )}`}
                    >
                      {getInitials(emp.name)}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-extrabold">{emp.name}</h3>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          {emp.profile?.department ?? emp.profile?.role ?? 'Staff'}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        {emp.profile?.jobTitle || emp.profile?.email || 'Operations Team Member'}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openNewTaskModal(emp.name)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#101742]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#101742] transition hover:bg-[#101742] hover:text-white dark:bg-blue-500/20 dark:text-blue-300 dark:hover:bg-blue-600 dark:hover:text-white"
                  >
                    <Plus size={12} />
                    Assign
                  </button>
                </div>

                <div className="mt-3 flex items-center justify-between text-[11px] font-bold">
                  <span style={{ color: 'var(--text-muted)' }}>
                    {emp.active} Active · {emp.done} Done ·{' '}
                    <span className={emp.overdue > 0 ? 'text-[#D31D28]' : ''}>{emp.overdue} Overdue</span>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">{emp.pct}% Complete</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${emp.pct}%` }} />
                </div>

                <div className="mt-3.5 space-y-2">
                  {empFiltered.length === 0 ? (
                    <div className="rounded-xl border border-dashed py-5 text-center text-[11px] font-semibold" style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}>
                      No matching tasks assigned yet.
                    </div>
                  ) : (
                    empFiltered.map((t) => (
                      <div
                        key={t.id}
                        onClick={() => setSelectedTaskId(t.id)}
                        className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 transition hover:border-[#1b2566]/50"
                        style={inputStyle}
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold">{t.title}</div>
                          <div className="mt-0.5 flex items-center gap-2 text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                            <span>{t.tag}</span>
                            {t.clientName && <span>· {t.clientName}</span>}
                            <span>· Due {t.dueDate}</span>
                          </div>
                        </div>
                        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-extrabold ${STATUS_META[t.status].badge}`}>
                          {t.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL 1: ADD EMPLOYEE */}
      {showAddEmployee && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="crm-card w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between border-b bg-gradient-to-r from-[#101742] to-[#1b2566] px-5 py-4 text-white" style={{ borderColor: 'var(--border-warm)' }}>
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-white/15">
                  <UserPlus size={18} />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold">Add New Employee</h3>
                  <p className="text-[11px] text-blue-100/80">Registers staff across tasks, dossiers &amp; Admin Center</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowAddEmployee(false)} className="rounded-lg p-1 text-white/80 hover:bg-white/15">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateEmployee} className="space-y-3.5 p-5">
              {empError && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300">
                  {empError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Full Name *
                  </label>
                  <input
                    required
                    value={empName}
                    onChange={(e) => setEmpName(e.target.value)}
                    placeholder="e.g., Tariq Al-Harbi"
                    className={inputCls}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Job Title
                  </label>
                  <input
                    value={empJobTitle}
                    onChange={(e) => setEmpJobTitle(e.target.value)}
                    placeholder="e.g., Senior PRO Officer"
                    className={inputCls}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Department
                  </label>
                  <select value={empDept} onChange={(e) => setEmpDept(e.target.value as Department)} className={inputCls} style={inputStyle}>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    CRM Access Role
                  </label>
                  <select
                    value={empRole}
                    onChange={(e) => setEmpRole(e.target.value as 'ADMIN' | 'MANAGER' | 'STAFF')}
                    className={inputCls}
                    style={inputStyle}
                  >
                    <option value="STAFF">STAFF (Operations)</option>
                    <option value="MANAGER">MANAGER (Department Lead)</option>
                    <option value="ADMIN">ADMIN (Full Access)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Work Email *
                  </label>
                  <div className="relative">
                    <Mail size={13} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={empEmail}
                      onChange={(e) => setEmpEmail(e.target.value)}
                      placeholder="tariq@khdream.sa"
                      className={`${inputCls} pl-8`}
                      style={inputStyle}
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Phone / WhatsApp
                  </label>
                  <div className="relative">
                    <Phone size={13} className="absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
                    <input
                      value={empPhone}
                      onChange={(e) => setEmpPhone(e.target.value)}
                      placeholder="+966 5X XXX XXXX"
                      className={`${inputCls} pl-8`}
                      style={inputStyle}
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 border-t pt-3" style={{ borderColor: 'var(--border-warm)' }}>
                <button
                  type="button"
                  onClick={() => setShowAddEmployee(false)}
                  className="rounded-xl border px-4 py-2 text-xs font-bold"
                  style={{ borderColor: 'var(--border-warm)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#D31D28] px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110"
                >
                  <UserCheck size={14} />
                  Save Employee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: NEW TASK */}
      {showNewTask && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="crm-card w-full max-w-lg overflow-hidden rounded-2xl shadow-2xl">
            <div className="flex items-center justify-between border-b bg-gradient-to-r from-[#101742] to-[#1b2566] px-5 py-4 text-white" style={{ borderColor: 'var(--border-warm)' }}>
              <div className="flex items-center gap-2.5">
                <span className="grid size-9 place-items-center rounded-xl bg-white/15">
                  <Plus size={18} />
                </span>
                <div>
                  <h3 className="text-sm font-extrabold">Assign Employee Task</h3>
                  <p className="text-[11px] text-blue-100/80">Create a trackable deliverable with deadline &amp; priority</p>
                </div>
              </div>
              <button type="button" onClick={() => setShowNewTask(false)} className="rounded-lg p-1 text-white/80 hover:bg-white/15">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-3.5 p-5">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Task Title *
                </label>
                <input
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g., Renew Qiwa & GOSI batch for Al-Noor Group"
                  className={inputCls}
                  style={inputStyle}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Assign To Employee
                  </label>
                  <select value={taskOwner} onChange={(e) => setTaskOwner(e.target.value)} className={inputCls} style={inputStyle}>
                    {rosterStats.map((r) => (
                      <option key={r.name} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Department
                  </label>
                  <select value={taskDept} onChange={(e) => setTaskDept(e.target.value as Department)} className={inputCls} style={inputStyle}>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Priority
                  </label>
                  <select value={taskPriority} onChange={(e) => setTaskPriority(e.target.value as TaskPriority)} className={inputCls} style={inputStyle}>
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Due Date
                  </label>
                  <input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} className={inputCls} style={inputStyle} />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Linked Client
                  </label>
                  <select value={taskClient} onChange={(e) => setTaskClient(e.target.value)} className={inputCls} style={inputStyle}>
                    <option value="">Internal / General</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.companyName}>
                        {c.companyName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Notes / Instructions
                </label>
                <textarea
                  rows={3}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Optional scope, portal credentials note, or deliverables..."
                  className={inputCls}
                  style={inputStyle}
                />
              </div>

              <div className="flex justify-end gap-2 border-t pt-3" style={{ borderColor: 'var(--border-warm)' }}>
                <button
                  type="button"
                  onClick={() => setShowNewTask(false)}
                  className="rounded-xl border px-4 py-2 text-xs font-bold"
                  style={{ borderColor: 'var(--border-warm)' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#101742] px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110"
                >
                  <Plus size={14} />
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SLIDE-OVER TASK DETAIL & CHECKLIST DRAWER */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs" onClick={() => setSelectedTaskId(null)}>
          <div
            className="crm-card flex h-full w-full max-w-md flex-col overflow-y-auto border-l p-5 shadow-2xl"
            style={{ borderColor: 'var(--border-warm)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b pb-3.5" style={{ borderColor: 'var(--border-warm)' }}>
              <div>
                <span className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${STATUS_META[selectedTask.status].badge}`}>
                  {selectedTask.status}
                </span>
                <h3 className="mt-1.5 text-base font-extrabold leading-snug">{selectedTask.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTaskId(null)}
                className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 flex-1">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Task Title
                </label>
                <input
                  value={selectedTask.title}
                  onChange={(e) => onUpdate({ ...selectedTask, title: e.target.value })}
                  className={inputCls}
                  style={inputStyle}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Assigned Employee
                  </label>
                  <select
                    value={selectedTask.owner}
                    onChange={(e) => onUpdate({ ...selectedTask, owner: e.target.value })}
                    className={inputCls}
                    style={inputStyle}
                  >
                    {rosterStats.map((r) => (
                      <option key={r.name} value={r.name}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Status
                  </label>
                  <select
                    value={selectedTask.status}
                    onChange={(e) => onMove(selectedTask.id, e.target.value as WorkStatus)}
                    className={inputCls}
                    style={inputStyle}
                  >
                    {COLUMNS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Department
                  </label>
                  <select
                    value={selectedTask.tag}
                    onChange={(e) => onUpdate({ ...selectedTask, tag: e.target.value })}
                    className={inputCls}
                    style={inputStyle}
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Priority
                  </label>
                  <select
                    value={selectedTask.priority}
                    onChange={(e) => onUpdate({ ...selectedTask, priority: e.target.value as TaskPriority })}
                    className={inputCls}
                    style={inputStyle}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={selectedTask.dueDate}
                    onChange={(e) => onUpdate({ ...selectedTask, dueDate: e.target.value })}
                    className={inputCls}
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                    Client
                  </label>
                  <select
                    value={selectedTask.clientName}
                    onChange={(e) => onUpdate({ ...selectedTask, clientName: e.target.value })}
                    className={inputCls}
                    style={inputStyle}
                  >
                    <option value="">Internal / General</option>
                    {clients.map((c) => (
                      <option key={c.id} value={c.companyName}>
                        {c.companyName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase" style={{ color: 'var(--text-muted)' }}>
                  Notes &amp; Description
                </label>
                <textarea
                  rows={3}
                  value={selectedTask.description ?? ''}
                  onChange={(e) => onUpdate({ ...selectedTask, description: e.target.value })}
                  placeholder="Add task instructions or execution notes..."
                  className={inputCls}
                  style={inputStyle}
                />
              </div>

              {/* Interactive Subtask Checklist */}
              <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border-warm)' }}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    Subtask Checklist
                  </span>
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    {selectedTask.checklist?.filter((c) => c.done).length ?? 0}/{selectedTask.checklist?.length ?? 0}
                  </span>
                </div>

                <div className="mt-2.5 space-y-1.5">
                  {(selectedTask.checklist ?? []).map((chk) => (
                    <div key={chk.id} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-slate-50 dark:hover:bg-slate-800/60">
                      <button
                        type="button"
                        onClick={() => handleToggleChecklist(selectedTask, chk.id)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-semibold"
                      >
                        {chk.done ? (
                          <CheckSquare size={14} className="shrink-0 text-emerald-600" />
                        ) : (
                          <Square size={14} className="shrink-0 text-slate-400" />
                        )}
                        <span className={chk.done ? 'line-through opacity-60' : ''}>{chk.text}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteChecklistItem(selectedTask, chk.id)}
                        className="text-slate-400 hover:text-rose-600"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="mt-2.5 flex gap-1.5">
                  <input
                    value={newCheckText}
                    onChange={(e) => setNewCheckText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddChecklistItem(selectedTask);
                      }
                    }}
                    placeholder="Add subtask step..."
                    className={inputCls}
                    style={inputStyle}
                  />
                  <button
                    type="button"
                    onClick={() => handleAddChecklistItem(selectedTask)}
                    className="shrink-0 rounded-xl bg-[#101742] px-3 text-xs font-bold text-white hover:brightness-110"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t pt-3.5" style={{ borderColor: 'var(--border-warm)' }}>
              <button
                type="button"
                onClick={() => {
                  onDelete(selectedTask.id);
                  setSelectedTaskId(null);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50"
              >
                <Trash2 size={14} />
                Delete Task
              </button>
              <button
                type="button"
                onClick={() => setSelectedTaskId(null)}
                className="rounded-xl bg-[#101742] px-4 py-2 text-xs font-bold text-white"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
