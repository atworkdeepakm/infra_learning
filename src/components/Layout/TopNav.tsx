import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  CircleDot,
  GitBranch,
  Layers,
  Network,
  Search,
  Server,
  X,
} from 'lucide-react';
import {
  AppSection,
  DataCenterDevice,
  DepthLevel,
  StorageProtocol,
} from '../../types/infra';
import { DOMAIN_THEME } from '../../utils/domainColors';

interface TopNavProps {
  section: AppSection;
  depth: DepthLevel;
  storageProtocol: StorageProtocol;
  activeDrillDown: {
    id: string;
    title: string;
    breadcrumbZone: string;
  } | null;
  devices: DataCenterDevice[];
  onChangeSection: (sec: AppSection) => void;
  onChangeDepth: (depth: DepthLevel) => void;
  onChangeStorageProtocol: (protocol: StorageProtocol) => void;
  onBackToDataCenter: () => void;
  onSearchSelectDevice: (device: DataCenterDevice) => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  section,
  depth,
  storageProtocol,
  activeDrillDown,
  devices,
  onChangeSection,
  onChangeDepth,
  onChangeStorageProtocol,
  onBackToDataCenter,
  onSearchSelectDevice,
}) => {
  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return devices.slice(0, 7);
    return devices
      .filter((d) =>
        `${d.name} ${d.subtitle} ${d.collectionBadge} ${d.zoneId}`.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [devices, query]);

  return (
    <header className="pointer-events-auto fixed left-0 right-0 top-0 z-50 h-[52px] border-b border-slate-800/90 bg-[#0b0f19]/95 backdrop-blur-xl">
      <div className="flex h-full items-center justify-between gap-3 px-4">
        {/* Left: Brand + Separate Section Switcher */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-blue-500/40 bg-blue-500/15 text-blue-400">
              <Layers className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-tight text-white">InfraAtlas</span>
          </div>

          <div className="h-5 w-px bg-slate-800" />

          {/* Section Switcher: Completely Separate Top-Level Tabs */}
          <nav
            aria-label="Primary Sections"
            className="flex items-center rounded-lg border border-slate-800 bg-[#111827] p-0.5 text-xs"
          >
            <button
              type="button"
              onClick={() => onChangeSection('datacenter')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition ${
                section === 'datacenter'
                  ? 'bg-blue-500/20 text-blue-200 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Server className="h-3.5 w-3.5" />
              <span>Data Center Live Map</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSection('object-models')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition ${
                section === 'object-models'
                  ? 'bg-purple-500/20 text-purple-200 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <CircleDot className="h-3.5 w-3.5" />
              <span>Simple Object Models</span>
            </button>
          </nav>
        </div>

        {/* Center: Breadcrumbs (when zoomed) OR 3-Tier Depth Selector (Data Center Overview) */}
        {section === 'datacenter' && (
          <div className="flex min-w-0 items-center gap-2">
            {activeDrillDown ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onBackToDataCenter}
                  className="flex shrink-0 items-center gap-1.5 rounded-lg border border-blue-500/45 bg-blue-500/15 px-2.5 py-1 text-xs font-semibold text-blue-200 transition hover:bg-blue-500/25"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Data Center</span>
                </button>
                <div className="hidden items-center gap-1 rounded-lg border border-slate-800 bg-[#111827] px-2.5 py-1 text-xs text-slate-300 md:flex">
                  <button
                    type="button"
                    onClick={onBackToDataCenter}
                    className="text-slate-400 hover:text-white"
                  >
                    Data Center
                  </button>
                  <ChevronRight className="h-3 w-3 text-slate-600" />
                  <span className="text-slate-400">{activeDrillDown.breadcrumbZone}</span>
                  <ChevronRight className="h-3 w-3 text-slate-600" />
                  <span className="truncate font-semibold text-white">{activeDrillDown.title}</span>
                </div>
              </div>
            ) : (
              <div
                role="group"
                aria-label="Depth Selector"
                className="flex items-center rounded-lg border border-slate-800 bg-[#111827] p-0.5 text-[11px]"
              >
                <span className="hidden px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 xl:inline">
                  Depth:
                </span>
                {(
                  [
                    { level: 1 as DepthLevel, short: 'Level 1: High Level' },
                    { level: 2 as DepthLevel, short: 'Level 2: High Level + Details' },
                    { level: 3 as DepthLevel, short: 'Level 3: Full Collection Depth' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.level}
                    type="button"
                    onClick={() => onChangeDepth(item.level)}
                    className={`rounded-md px-2.5 py-1 font-semibold transition whitespace-nowrap ${
                      depth === item.level
                        ? 'bg-emerald-500/20 text-emerald-200 shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <span className="hidden lg:inline">{item.short}</span>
                    <span className="lg:hidden">Depth {item.level}</span>
                  </button>
                ))}
              </div>
            )}

            {/* Storage Protocol Switch visible at Depth 3 on Overview */}
            {!activeDrillDown && depth === 3 && (
              <div className="hidden items-center rounded-lg border border-slate-800 bg-[#111827] p-0.5 text-[11px] xl:flex">
                <button
                  type="button"
                  onClick={() => onChangeStorageProtocol('fc')}
                  className={`flex items-center gap-1 rounded px-2 py-1 font-semibold transition ${
                    storageProtocol === 'fc'
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <GitBranch className="h-3 w-3" />
                  <span>FC</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeStorageProtocol('iscsi')}
                  className={`flex items-center gap-1 rounded px-2 py-1 font-semibold transition ${
                    storageProtocol === 'iscsi'
                      ? 'bg-blue-500/20 text-blue-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Network className="h-3 w-3" />
                  <span>iSCSI</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Right: Quick Device Search (Data Center mode) */}
        {section === 'datacenter' ? (
          <div ref={searchRef} className="relative shrink-0">
            <div className="flex items-center rounded-lg border border-slate-800 bg-[#111827] px-2.5 py-1 focus-within:border-blue-500/70">
              <Search className="mr-1.5 h-3.5 w-3.5 text-slate-400" />
              <input
                id="infraatlas-search"
                type="text"
                value={query}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchResults.length > 0) {
                    onSearchSelectDevice(searchResults[0]);
                    setQuery('');
                    setSearchOpen(false);
                  } else if (e.key === 'Escape') {
                    setSearchOpen(false);
                    (e.target as HTMLInputElement).blur();
                  }
                }}
                placeholder="Search devices..."
                className="w-32 bg-transparent text-xs text-slate-100 placeholder-slate-500 outline-none sm:w-44"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-3 w-3" />
                </button>
              )}
            </div>

            {searchOpen && (
              <div className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-slate-700 bg-[#0f172a] p-1.5 shadow-2xl">
                <div className="px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {query ? `Matches (${searchResults.length})` : 'Jump to Component'}
                </div>
                {searchResults.length === 0 ? (
                  <div className="px-2 py-3 text-center text-xs text-slate-400">No matches</div>
                ) : (
                  <div className="max-h-64 space-y-0.5 overflow-y-auto">
                    {searchResults.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => {
                          onSearchSelectDevice(d);
                          setQuery('');
                          setSearchOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-800/80"
                      >
                        <div>
                          <div className="text-xs font-medium text-slate-100">{d.name}</div>
                          <div className="font-mono text-[10px] text-slate-400">{d.subtitle}</div>
                        </div>
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[9px] font-semibold ${DOMAIN_THEME[d.domain].badgeClass}`}
                        >
                          {d.zoneId}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="hidden items-center gap-2 font-mono text-[11px] text-slate-400 md:flex">
            <span>Minimal Entity-Relationship Graph Mode</span>
          </div>
        )}
      </div>
    </header>
  );
};
