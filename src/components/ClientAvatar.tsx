import React from 'react';
import { Client } from '../types/crm';

interface ClientAvatarProps {
  client: Pick<Client, 'companyName' | 'name' | 'avatarUrl' | 'status'>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showStatusDot?: boolean;
}

const SIZES = {
  sm: 'size-9 text-xs',
  md: 'size-14 text-lg',
  lg: 'size-16 text-xl',
  xl: 'size-20 text-2xl',
};

const DOT_COLOR: Record<Client['status'], string> = {
  Active: 'bg-emerald-500',
  Pending: 'bg-amber-500',
  Expired: 'bg-[#dc1e2a]',
};

function getInitials(companyName: string, fallbackName: string): string {
  const words = (companyName || fallbackName || 'KH')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) return `${words[0][0]}${words[1][0]}`.toUpperCase();
  return words[0].slice(0, 2).toUpperCase();
}

export const ClientAvatar: React.FC<ClientAvatarProps> = ({
  client,
  size = 'md',
  showStatusDot = true,
}) => {
  const initials = getInitials(client.companyName, client.name);
  return (
    <div className="relative shrink-0">
      {client.avatarUrl ? (
        <img
          src={client.avatarUrl}
          alt={client.companyName}
          className={`${SIZES[size]} rounded-full border-2 border-white object-cover shadow-[0_6px_14px_-4px_rgba(16,23,66,0.38)] dark:border-slate-700`}
        />
      ) : (
        <div
          className={`${SIZES[size]} grid place-items-center rounded-full border-2 border-white bg-gradient-to-br from-[#1b2566] via-[#26358c] to-[#dc1e2a] font-extrabold text-white shadow-[0_6px_14px_-4px_rgba(16,23,66,0.38)] dark:border-slate-700`}
        >
          {initials}
        </div>
      )}
      {showStatusDot && (
        <span
          title={client.status}
          className={`absolute end-0.5 bottom-0.5 size-3 rounded-full border-2 border-white dark:border-slate-800 ${DOT_COLOR[client.status]}`}
        />
      )}
    </div>
  );
};
