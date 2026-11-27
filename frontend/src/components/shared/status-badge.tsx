import { AlertTriangle, Check, CircleDot, Clock, Trophy, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { Badge, type BadgeTone } from '@/components/ui/primitives'

const STATUS: Record<string, { tone: BadgeTone; icon?: ReactNode }> = {
  // Leads
  New: { tone: 'blue', icon: <CircleDot aria-hidden /> },
  Contacted: { tone: 'neutral' },
  Qualified: { tone: 'teal', icon: <Check aria-hidden /> },
  Proposal: { tone: 'warm' },
  Converted: { tone: 'success', icon: <Check aria-hidden /> },
  Lost: { tone: 'danger', icon: <X aria-hidden /> },
  // Deals
  Discovery: { tone: 'blue' },
  'Requirement Confirmed': { tone: 'neutral' },
  'Proposal Sent': { tone: 'warm' },
  Negotiation: { tone: 'teal' },
  Won: { tone: 'success', icon: <Trophy aria-hidden /> },
  // Activities
  Pending: { tone: 'neutral', icon: <Clock aria-hidden /> },
  Completed: { tone: 'success', icon: <Check aria-hidden /> },
  Cancelled: { tone: 'neutral', icon: <X aria-hidden /> },
  Overdue: { tone: 'danger', icon: <AlertTriangle aria-hidden /> },
  // Tickets
  Open: { tone: 'blue', icon: <CircleDot aria-hidden /> },
  'In Progress': { tone: 'teal' },
  Waiting: { tone: 'warning', icon: <Clock aria-hidden /> },
  Resolved: { tone: 'success', icon: <Check aria-hidden /> },
  Closed: { tone: 'neutral' },
  // Priority
  High: { tone: 'danger', icon: <AlertTriangle aria-hidden /> },
  Medium: { tone: 'warning' },
  Low: { tone: 'neutral' },
  // Record state
  Active: { tone: 'success' },
  Prospect: { tone: 'blue' },
  Inactive: { tone: 'neutral' },
}

export function StatusBadge({ status }: { status: string }) {
  const config = STATUS[status] ?? { tone: 'neutral' as const }
  return (
    <Badge tone={config.tone}>
      {config.icon}
      {status}
    </Badge>
  )
}
