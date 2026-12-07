import React, { useEffect, useState } from 'react';
import { ArrowRight, Plus, Search, Trash2 } from 'lucide-react';
import {
  Client,
  StaffUser,
  TaskPriority,
  WorkItem,
  WorkModule,
  WorkStatus,
} from '../types/crm';
import { addDaysISO, isOverdueDate, todayISO } from '../utils/crmHelpers';

interface ModuleConfig {
  title: string;
  subtitle: string;
  tagLabel: string;
  tags: string[];
  valueLabel?: string;
  kpis: [string, string, string];
  placeholder: string;
}

const CONFIG: Record<WorkModule, ModuleConfig> = {
  'employee-tasks': {
    title: 'Employee Tasks',
    subtitle: 'Assign and track internal work for every staff member',
    tagLabel: 'Department',
    tags: ['PRO', 'Accounts', 'Sales', 'Support', 'Admin'],
    kpis: ['Total Tasks', 'In Progress', 'Done'],
    placeholder: 'Task title (e.g., Prepare Qiwa contract batch)...',
  },
};

const COLUMNS: WorkStatus[] = ['To Do', 'In Progress', 'Review', 'Done'];
const PRIORITIES: TaskPriority[] = ['Urgent', 'High', 'Normal', 'Low'];

interface TeamGrowthViewsProps {
  module: WorkModule;
  items: WorkItem[];
  clients: Client[];
  staff: StaffUser[];
  onAdd: (item: Omit<WorkItem, 'id'>) => void;
  onMove: (id: string, status: WorkStatus) => void;
  onDelete: (id: string) => void;
}

export const TeamGrowthViews: React.FC<TeamGrowthViewsProps> = ({
  module,
  items,
  clients,
  staff,
  onAdd,
  onMove,
  onDelete,
}) => {
  const cfg = CONFIG[module];
  const moduleItems = items.filter((i) => i.module === module);

  const [title, setTitle] = useState('');
  const [owner, setOwner] = useState(staff[0]?.fullName ?? 'KH Rahul');
  const [client, setClient] = useState('');
  const [tag, setTag] = useState(cfg.tags[0]);
  const [due, setDue] = useState(() => addDaysISO(todayISO(), 7));
  const [priority, setPriority] = useState<TaskPriority>('Normal');
  const [value, setValue] = useState('');
  const [search, setSearch] = useState('');
  const [ownerFilter, setOwnerFilter] = useState('all');

  // Reset the tag when switching module so the select always has a valid value.
  const safeTag = cfg.tags.includes(tag) ? tag : cfg.tags[0];

  useEffect(() => {
    if (!staff.some((s) => s.fullName === owner) && staff[0]?.fullName) {
      setOwner(staff[0].fullName);
    }
  }, [staff, owner]);

  const filtered = moduleItems.filter((i) => {
    const q = search.toLowerCase();
    const matchesQ = i.title.toLowerCase().includes(q) || i.clientName.toLowerCase().includes(q);
    const matchesOwner = ownerFilter === 'all' || i.owner === ownerFilter;
    return matchesQ && matchesOwner;
  });

  const inProgress = moduleItems.filter((i) => i.status === 'In Progress' || i.status === 'Review').length;
  const done = moduleItems.filter((i) => i.status === 'Done').length;
  const overdueCount = moduleItems.filter((i) => i.status !== 'Done' && isOverdueDate(i.dueDate)).length;
  const totalValue = moduleItems.reduce((s, i) => s + i.value, 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAdd({
      module,
      title: title.trim(),
      owner,
      clientName: client,
      tag: safeTag,
      dueDate: due,
      priority,
      status: 'To Do',
      value: Number(value) || 0,
    });
    setTitle('');
    setValue('');
  };

  const field =
    'rounded-xl border px-3 py-2 text-xs font-semibold outline-none focus:border-[#1b2566]';
  const fieldStyle = { borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' };

  const owners = Array.from(new Set([...staff.map((s) => s.fullName), ...moduleItems.map((i) => i.owner)]));

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[24px] font-bold">{cfg.title}</h1>
        <p className="text-[13px]" style={{ color: 'var(--text-muted)' }}>
          {cfg.subtitle}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        {[
          { label: cfg.kpis[0], value: moduleItems.length },
          { label: cfg.kpis[1], value: inProgress },
          { label: cfg.kpis[2], value: done },
          cfg.valueLabel
            ? {
                label: cfg.valueLabel.replace(' (SAR)', ' Total'),
                value: `${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })} SAR`,
              }
            : { label: 'Overdue', value: overdueCount },
        ].map((k) => (
          <div key={k.label} className="crm-card hover-lift rounded-2xl p-4 sm:p-5">
            <div className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>
              {k.label}
            </div>
            <div className="mt-1.5 text-2xl font-extrabold tabular-nums sm:text-3xl">{k.value}</div>
          </div>
        ))}
      </div>

      {/* Quick add */}
      <form onSubmit={submit} className="crm-card flex flex-wrap items-center gap-2.5 rounded-2xl p-3.5">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={cfg.placeholder}
          className={`${field} min-w-[220px] flex-1 !font-normal`}
          style={fieldStyle}
        />
        <select value={owner} onChange={(e) => setOwner(e.target.value)} className={field} style={fieldStyle}>
          {(owners.length ? owners : ['KH Rahul']).map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <select value={client} onChange={(e) => setClient(e.target.value)} className={field} style={fieldStyle}>
          <option value="">No client</option>
          {clients.map((c) => (
            <option key={c.id} value={c.companyName}>
              {c.companyName}
            </option>
          ))}
        </select>
        <select value={safeTag} onChange={(e) => setTag(e.target.value)} className={field} style={fieldStyle} title={cfg.tagLabel}>
          {cfg.tags.map((tg) => (
            <option key={tg} value={tg}>
              {tg}
            </option>
          ))}
        </select>
        {cfg.valueLabel && (
          <input
            type="number"
            min="0"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={cfg.valueLabel}
            className={`${field} w-32 !font-normal`}
            style={fieldStyle}
          />
        )}
        <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={field} style={fieldStyle} />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskPriority)}
          className={field}
          style={fieldStyle}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button type="submit" className="brand-cta inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs">
          <Plus size={14} /> Add
        </button>
      </form>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div
          className="flex min-w-[200px] flex-1 items-center gap-2 rounded-xl border px-3 py-1.5 text-xs"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <Search size={14} className="text-[#dc1e2a]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search..."
            className="w-full bg-transparent outline-none"
          />
        </div>
        <select
          value={ownerFilter}
          onChange={(e) => setOwnerFilter(e.target.value)}
          className="rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none"
          style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-warm)' }}
        >
          <option value="all">All owners</option>
          {owners.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
      </div>

      {/* Board */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {COLUMNS.map((col) => {
          const colItems = filtered.filter((i) => i.status === col);
          return (
            <div key={col} className="crm-card flex min-h-[240px] flex-col rounded-2xl p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[13.5px] font-bold">{col}</span>
                <span className="rounded-full bg-[#1b2566]/10 px-2 py-0.5 text-xs font-bold text-[#1b2566] dark:bg-blue-500/20 dark:text-blue-300">
                  {colItems.length}
                </span>
              </div>

              {colItems.length === 0 ? (
                <div
                  className="flex flex-1 items-center justify-center rounded-xl border border-dashed p-4 text-xs"
                  style={{ borderColor: 'var(--border-warm)', color: 'var(--text-muted)' }}
                >
                  Nothing in {col}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {colItems.map((it) => (
                    <div
                      key={it.id}
                      className="rounded-xl border p-3 text-xs"
                      style={{ borderColor: 'var(--border-warm)', backgroundColor: 'var(--bg-card-subtle)' }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="rounded bg-[#1b2566] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          {it.tag}
                        </span>
                        <span
                          className={`font-bold ${
                            it.priority === 'Urgent' || it.priority === 'High' ? 'text-[#dc1e2a]' : ''
                          }`}
                        >
                          {it.priority}
                        </span>
                      </div>
                      <div className="mt-1.5 text-[13px] font-bold">{it.title}</div>
                      <div className="mt-1" style={{ color: 'var(--text-muted)' }}>
                        {it.owner}
                        {it.clientName ? ` · ${it.clientName}` : ''} · {it.dueDate}
                      </div>
                      {it.value > 0 && (
                        <div className="mt-1 font-bold">{it.value.toLocaleString('en-US')} SAR</div>
                      )}
                      <div className="mt-2.5 flex flex-wrap items-center gap-1">
                        {COLUMNS.filter((c) => c !== col).map((dest) => (
                          <button
                            key={dest}
                            onClick={() => onMove(it.id, dest)}
                            className="inline-flex items-center gap-0.5 rounded border px-2 py-0.5 text-[10px] font-semibold hover:border-[#1b2566]"
                            style={{ borderColor: 'var(--border-warm)' }}
                          >
                            <ArrowRight size={9} className="rtl:rotate-180" /> {dest}
                          </button>
                        ))}
                        <button
                          onClick={() => onDelete(it.id)}
                          className="ms-auto rounded border p-1 text-red-500 hover:bg-red-500/10"
                          style={{ borderColor: 'var(--border-warm)' }}
                          aria-label="Remove"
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
    </div>
  );
};
