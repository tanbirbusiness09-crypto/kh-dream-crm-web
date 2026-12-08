import React, { useEffect, useState } from 'react';
import { Check, Kanban, List, Plus, RotateCcw, Search, Target, Trash2 } from 'lucide-react';
import {
  Client,
  ClientTask,
  Language,
  TaskPlatform,
  TaskPriority,
  TaskStatus,
} from '../types/crm';
import { addDaysISO, isOverdueDate, todayISO } from '../utils/crmHelpers';
import { WorkspaceFeedback } from './WorkspaceFeedback';

interface ClientTasksViewProps {
  tasks: ClientTask[];
  clients: Client[];
  lang: Language;
  adminName?: string;
  staffNames?: string[];
  saveError: string;
  completedTaskId?: string;
  onAddTask: (task: Omit<ClientTask, 'id'>) => boolean;
  onUpdateStatus: (id: string, status: TaskStatus) => void;
  onDeleteTask: (id: string) => void;
}

const PLATFORMS: TaskPlatform[] = [
  'MISA',
  'Qiwa',
  'Muqeem',
  'Mudad',
  'ZATCA',
  'Chamber',
  'CR',
  'Absher',
  'Gmail',
  'Other',
];

export const ClientTasksView: React.FC<ClientTasksViewProps> = ({
  tasks,
  clients,
  lang,
  adminName = 'Admin',
  staffNames = [],
  saveError,
  completedTaskId,
  onAddTask,
  onUpdateStatus,
  onDeleteTask,
}) => {
  const [viewMode, setViewMode] = useState<'board' | 'list' | 'focus'>('board');
  const [search, setSearch] = useState('');
  const [clientFilter, setClientFilter] = useState('all');
  const [platformFilter, setPlatformFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'urgency' | 'deadline' | 'newest'>('urgency');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // Quick add bar state
  const [quickTitle, setQuickTitle] = useState('');
  const [quickClient, setQuickClient] = useState(clients[0]?.id ?? '');
  const [quickPlatform, setQuickPlatform] = useState<TaskPlatform>('MISA');
  const [quickDue, setQuickDue] = useState(() => addDaysISO(todayISO(), 7));
  const [quickPriority, setQuickPriority] = useState<TaskPriority>('High');
  const [quickAssignee, setQuickAssignee] = useState(adminName);
  const [quickFeedback, setQuickFeedback] = useState<{ saved: boolean; id: number } | null>(null);

  useEffect(() => {
    if (!clients.some((c) => c.id === quickClient)) {
      setQuickClient(clients[0]?.id ?? '');
    }
  }, [clients, quickClient]);

  useEffect(() => {
    if (!quickFeedback?.saved) return;
    const timeout = window.setTimeout(() => setQuickFeedback(null), 2300);
    return () => window.clearTimeout(timeout);
  }, [quickFeedback]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const foundClient = clients.find((c) => c.id === quickClient) ?? clients[0];
    const saved = onAddTask({
      title: quickTitle.trim(),
      clientId: foundClient?.id ?? 'cl-1',
      clientName: foundClient?.companyName ?? 'Kh Dream Company',
      platform: quickPlatform,
      assignee: quickAssignee || adminName,
      dueDate: quickDue,
      priority: quickPriority,
      status: 'New',
    });
    setQuickFeedback((current) => ({ saved, id: (current?.id ?? 0) + 1 }));
    if (saved) setQuickTitle('');
  };

  const priorityWeight: Record<TaskPriority, number> = { Urgent: 0, High: 1, Normal: 2, Low: 3 };

  const filtered = tasks
    .filter((t) => {
      const q = search.toLowerCase();
      const title = (t.title ?? '').toLowerCase();
      const clientName = (t.clientName ?? '').toLowerCase();
      const matchesQ = title.includes(q) || clientName.includes(q);
      const matchesClient = clientFilter === 'all' || t.clientId === clientFilter;
      const matchesPlat = platformFilter === 'all' || t.platform === platformFilter;
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesPrio = priorityFilter === 'all' || t.priority === priorityFilter;
      return matchesQ && matchesClient && matchesPlat && matchesStatus && matchesPrio;
    })
    .sort((a, b) => {
      if (sortBy === 'urgency') return (priorityWeight[a.priority] ?? 2) - (priorityWeight[b.priority] ?? 2);
      if (sortBy === 'deadline') return (a.dueDate ?? '').localeCompare(b.dueDate ?? '');
      return String(b.id ?? '').localeCompare(String(a.id ?? ''));
    });

  const activeCount = tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled').length;
  const overdueTasksCount = tasks.filter(
    (t) => t.status !== 'Completed' && t.status !== 'Cancelled' && isOverdueDate(t.dueDate)
  ).length;
  const completedCount = tasks.filter((t) => t.status === 'Completed').length;
  const completedPct = tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0;
  const completionMark = <Check aria-hidden="true" size={16} className="workspace-success-mark shrink-0 text-emerald-700 dark:text-emerald-400" />;

  const columns: { title: string; statuses: TaskStatus[]; targetStatus: TaskStatus }[] = [
    { title: 'New', statuses: ['New'], targetStatus: 'New' },
    { title: 'In Progress', statuses: ['In Progress'], targetStatus: 'In Progress' },
    { title: 'Waiting / Hold', statuses: ['Waiting', 'On Hold'], targetStatus: 'Waiting' },
    { title: 'Completed', statuses: ['Completed'], targetStatus: 'Completed' },
  ];

  return (
    <div className="space-y-5">
      {/* Header + View Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold">Client Tasks</h1>
          <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
            Manage MISA, Qiwa, Muqeem, ZATCA & Chamber workflows across clients
          </p>
        </div>

        <div
          className="flex items-center rounded-xl border p-1 text-xs font-semibold"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <button
            onClick={() => setViewMode('board')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
              viewMode === 'board' ? 'bg-[#1b2566] text-white' : ''
            }`}
          >
            <Kanban size={14} /> Board
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
              viewMode === 'list' ? 'bg-[#1b2566] text-white' : ''
            }`}
          >
            <List size={14} /> List
          </button>
          <button
            onClick={() => setViewMode('focus')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 ${
              viewMode === 'focus' ? 'bg-[#1b2566] text-white' : ''
            }`}
          >
            <Target size={14} /> Focus
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { label: 'Total Tasks', value: tasks.length },
          { label: 'Active', value: activeCount },
          { label: 'Overdue', value: overdueTasksCount },
          { label: `Completed (${completedPct}%)`, value: completedCount },
        ].map((kpi) => (
          <div key={kpi.label} className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
            <div className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>
              {kpi.label}
            </div>
            <div className="mt-1.5 text-3xl font-extrabold tabular-nums">{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Inline Quick Add Bar */}
      <form
        onSubmit={handleQuickAdd}
        className="crm-card flex flex-wrap items-center gap-2.5 rounded-2xl p-3.5"
      >
        <input
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Quick add task title (e.g., Renew MISA License)..."
          className="min-w-[200px] flex-1 rounded-xl border px-3 py-2 text-[13px] outline-none"
          style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
        />
        <select
          value={quickClient}
          onChange={(e) => setQuickClient(e.target.value)}
          className="rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
          style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
        >
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.companyName}</option>
          ))}
        </select>
        <select
          value={quickPlatform}
          onChange={(e) => setQuickPlatform(e.target.value as TaskPlatform)}
          className="rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
          style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
        >
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <input
          type="date"
          value={quickDue}
          onChange={(e) => setQuickDue(e.target.value)}
          className="rounded-xl border px-3 py-2 text-xs outline-none"
          style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
        />
        <select
          value={quickPriority}
          onChange={(e) => setQuickPriority(e.target.value as TaskPriority)}
          className="rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
          style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
        >
          {(['Urgent', 'High', 'Normal', 'Low'] as const).map((pr) => (
            <option key={pr} value={pr}>{pr}</option>
          ))}
        </select>
        {staffNames.length > 0 && (
          <select
            value={quickAssignee}
            onChange={(e) => setQuickAssignee(e.target.value)}
            className="rounded-xl border px-3 py-2 text-xs font-semibold outline-none"
            style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
            title="Assignee"
          >
            {staffNames.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        )}
        <button type="submit" className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
          <Plus size={14} /> Add
        </button>
        {quickFeedback && (
          <WorkspaceFeedback
            key={quickFeedback.id}
            message={quickFeedback.saved ? (lang === 'ar' ? 'تم الحفظ' : 'Saved') : saveError}
            error={!quickFeedback.saved}
          />
        )}
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <Search size={14} className="text-[#dc1e2a]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks, clients..."
            className="w-full bg-transparent outline-none"
          />
        </div>
        <select
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <option value="all">All clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>{c.companyName}</option>
          ))}
        </select>
        <select
          value={platformFilter}
          onChange={(e) => setPlatformFilter(e.target.value)}
          className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <option value="all">All platforms</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <option value="all">All statuses</option>
          {(['New', 'In Progress', 'Waiting', 'On Hold', 'Completed', 'Cancelled'] as const).map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value)}
          className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <option value="all">All priorities</option>
          {(['Urgent', 'High', 'Normal', 'Low'] as const).map((pr) => (
            <option key={pr} value={pr}>{pr}</option>
          ))}
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'urgency' | 'deadline' | 'newest')}
          className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <option value="urgency">Sort: Urgency</option>
          <option value="deadline">Sort: Deadline</option>
          <option value="newest">Sort: Newest</option>
        </select>
        <button
          onClick={() => {
            setSearch('');
            setClientFilter('all');
            setPlatformFilter('all');
            setStatusFilter('all');
            setPriorityFilter('all');
            setSortBy('urgency');
          }}
          className="inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <RotateCcw size={13} /> Reset
        </button>
      </div>

      {/* Board View */}
      {viewMode === 'board' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((col) => {
            const colTasks = filtered.filter((t) => col.statuses.includes(t.status));
            return (
              <div
                key={col.title}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggedId) {
                    onUpdateStatus(draggedId, col.targetStatus);
                    setDraggedId(null);
                  }
                }}
                className="crm-card flex min-h-[260px] flex-col rounded-2xl p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-[13.5px] font-bold">{col.title}</span>
                  <span className="rounded-full bg-[#1b2566]/10 px-2 py-0.5 text-xs font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                    {colTasks.length}
                  </span>
                </div>

                {colTasks.length === 0 ? (
                  <div
                    className="flex flex-1 items-center justify-center rounded-xl border border-dashed p-4 text-xs"
                    style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}
                  >
                    No tasks in {col.title}
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {colTasks.map((tk) => (
                      <div
                        key={tk.id}
                        draggable
                        onDragStart={() => setDraggedId(tk.id)}
                        onDragEnd={() => setDraggedId(null)}
                        className="cursor-grab rounded-xl border p-3 text-xs active:cursor-grabbing"
                        style={{
                          borderColor: 'var(--border-warm)',
                          backgroundColor: 'var(--bg-card-subtle)',
                        }}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="rounded bg-[#1b2566] px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {tk.platform}
                          </span>
                          <span className={`font-bold ${tk.priority === 'Urgent' || tk.priority === 'High' ? 'text-[#dc1e2a]' : ''}`}>
                            {tk.priority}
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5 text-[13px] font-bold">
                          {tk.title}
                          {tk.id === completedTaskId && tk.status === 'Completed' && completionMark}
                        </div>
                        <div className="mt-1" style={{ color: 'var(--text-muted)' }}>
                          {tk.clientName} · {tk.dueDate}
                        </div>
                        <div className="mt-2.5 flex flex-wrap items-center gap-1">
                          {columns
                            .filter((c) => c.targetStatus !== col.targetStatus)
                            .map((dest) => (
                              <button
                                key={dest.title}
                                onClick={() => onUpdateStatus(tk.id, dest.targetStatus)}
                                className="rounded border px-2 py-0.5 text-[10px] font-semibold hover:border-[#1b2566]"
                                style={{ borderColor: 'var(--border-warm)' }}
                              >
                                → {dest.title}
                              </button>
                            ))}
                          <button
                            onClick={() => onDeleteTask(tk.id)}
                            className="ms-auto rounded border p-1 text-red-500 hover:bg-red-500/10"
                            style={{ borderColor: 'var(--border-warm)' }}
                            title="Delete task"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* List / Focus Views */}
      {(viewMode === 'list' || viewMode === 'focus') && (
        <div className="crm-card rounded-2xl p-5">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No tasks match your filters. Use the quick add bar above to create one.
            </div>
          ) : (
            <div className="space-y-2.5">
              {(viewMode === 'focus'
                ? filtered.filter((t) => t.priority === 'Urgent' || t.priority === 'High')
                : filtered
              ).map((tk) => (
                <div
                  key={tk.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm"
                  style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                >
                  <div>
                    <div className="flex items-center gap-1.5 font-bold">
                      {tk.title}
                      {tk.id === completedTaskId && tk.status === 'Completed' && completionMark}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {tk.clientName} · {tk.platform} · Due {tk.dueDate}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={tk.status}
                      onChange={(e) => onUpdateStatus(tk.id, e.target.value as TaskStatus)}
                      className="rounded-lg border px-2.5 py-1 text-xs font-semibold outline-none"
                      style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card)' }}
                    >
                      {(['New', 'In Progress', 'Waiting', 'On Hold', 'Completed', 'Cancelled'] as const).map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(tk.id)}
                      className="rounded-lg border p-1.5 text-red-500 hover:bg-red-500/10"
                      style={{ borderColor: 'var(--border-warm)' }}
                      title="Delete task"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
