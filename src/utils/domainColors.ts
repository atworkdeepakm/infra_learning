import { FlowCategory, InfraDomain } from '../types/infra';

export interface DomainTheme {
  label: string;
  hex: string;
  softBg: string;
  border: string;
  badgeClass: string;
  pillClass: string;
  textClass: string;
}

export const DOMAIN_THEME: Record<InfraDomain, DomainTheme> = {
  compute: {
    label: 'Compute',
    hex: '#3b82f6',
    softBg: 'rgba(59, 130, 246, 0.08)',
    border: 'rgba(59, 130, 246, 0.35)',
    badgeClass: 'border-blue-500/40 bg-blue-500/15 text-blue-300',
    pillClass: 'bg-blue-500/20 text-blue-200 border-blue-400/50',
    textClass: 'text-blue-400',
  },
  storage: {
    label: 'Storage',
    hex: '#f59e0b',
    softBg: 'rgba(245, 158, 11, 0.08)',
    border: 'rgba(245, 158, 11, 0.35)',
    badgeClass: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    pillClass: 'bg-amber-500/20 text-amber-200 border-amber-400/50',
    textClass: 'text-amber-400',
  },
  network: {
    label: 'Network & Security',
    hex: '#10b981',
    softBg: 'rgba(16, 185, 129, 0.08)',
    border: 'rgba(16, 185, 129, 0.35)',
    badgeClass: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    pillClass: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
    textClass: 'text-emerald-400',
  },
  backup: {
    label: 'Backup & DR',
    hex: '#06b6d4',
    softBg: 'rgba(6, 182, 212, 0.08)',
    border: 'rgba(6, 182, 212, 0.35)',
    badgeClass: 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300',
    pillClass: 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
    textClass: 'text-cyan-400',
  },
  identity: {
    label: 'Identity & Cloud',
    hex: '#a855f7',
    softBg: 'rgba(168, 85, 247, 0.08)',
    border: 'rgba(168, 85, 247, 0.35)',
    badgeClass: 'border-purple-500/40 bg-purple-500/15 text-purple-300',
    pillClass: 'bg-purple-500/20 text-purple-200 border-purple-400/50',
    textClass: 'text-purple-400',
  },
};

export const FLOW_THEME: Record<
  FlowCategory,
  { label: string; shortLabel: string; hex: string; pillClass: string }
> = {
  network: {
    label: 'App / User Traffic',
    shortLabel: 'App / LAN',
    hex: '#10b981',
    pillClass: 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300',
  },
  storage: {
    label: 'Storage Block / File I/O',
    shortLabel: 'Storage I/O',
    hex: '#f59e0b',
    pillClass: 'border-amber-500/45 bg-amber-500/15 text-amber-300',
  },
  backup: {
    label: 'Backup & DR Streams',
    shortLabel: 'Backup',
    hex: '#06b6d4',
    pillClass: 'border-cyan-500/45 bg-cyan-500/15 text-cyan-300',
  },
  identity: {
    label: 'Identity & Auth',
    shortLabel: 'Identity / Auth',
    hex: '#a855f7',
    pillClass: 'border-purple-500/45 bg-purple-500/15 text-purple-300',
  },
};

export const FAULT_COLOR = '#ef4444';
