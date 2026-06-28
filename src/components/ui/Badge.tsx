import { cn, statusColor, statusLabel } from '@/lib/utils';
import { PlaceStatus } from '@/types';

interface BadgeProps {
  status: PlaceStatus;
  className?: string;
}

export function StatusBadge({ status, className }: BadgeProps) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium', statusColor(status), className)}>
      {statusLabel(status)}
    </span>
  );
}

interface GenericBadgeProps {
  label: string;
  className?: string;
}

export function Badge({ label, className }: GenericBadgeProps) {
  return (
    <span className={cn('inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-700', className)}>
      {label}
    </span>
  );
}
