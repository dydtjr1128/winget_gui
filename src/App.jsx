import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppWindow,
  CheckCircle2,
  CircleAlert,
  Download,
  LayoutList,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  ShieldAlert,
  Trash2,
  X
} from 'lucide-react';
import logoUrl from './assets/winget-gui-logo.png';
import {
  createTranslator,
  defaultLanguagePreference,
  formatDateTimeLabel,
  formatTimeLabel,
  languagePreferences,
  resolveLocalePreference
} from './i18n.mjs';
import LogPanel from './LogPanel.jsx';
import { logStore } from './logStore.mjs';
import { getQueueProgress } from './queueProgress.mjs';
import { readListCache, writeListCache } from './listCache.mjs';

const api = window.wingetApi ?? null;
const windowApi = window.windowApi ?? {
  minimize: async () => {},
  toggleMaximize: async () => false,
  close: async () => {},
  isMaximized: async () => false,
  onMaximizedChange: () => () => {}
};
const appApi = window.appApi ?? {
  isElevated: async () => false,
  restartElevated: async () => ({
    ok: false,
    message: 'Administrator elevation is available only in the desktop app.'
  })
};
const hasNativeApi = Boolean(window.wingetApi);
const emptyListMeta = {
  declaredUpgradeCount: null,
  unknownVersionCount: 0,
  parsedCount: 0,
  countMismatch: false,
  wingetMissing: false
};
const languagePreferenceStorageKey = 'winget-gui-language-preference';

// Apps winget cannot uninstall (system-owned, updated by their own updater), so
// the uninstall-then-install reinstall flow must never target them.
const selfUpdatingPackageIds = new Set(['Microsoft.Edge']);

function browserLanguageSource() {
  if (typeof navigator === 'undefined') {
    return [];
  }

  return [
    ...(Array.isArray(navigator.languages) ? navigator.languages : []),
    navigator.language
  ].filter(Boolean);
}

function readStoredLanguagePreference() {
  if (typeof localStorage === 'undefined') {
    return defaultLanguagePreference;
  }

  try {
    const stored = localStorage.getItem(languagePreferenceStorageKey);
    return languagePreferences.includes(stored) ? stored : defaultLanguagePreference;
  } catch {
    return defaultLanguagePreference;
  }
}

function writeStoredLanguagePreference(preference) {
  if (typeof localStorage === 'undefined') {
    return;
  }

  try {
    localStorage.setItem(languagePreferenceStorageKey, preference);
  } catch {
    // Keep the selected language for this session even when persistence is unavailable.
  }
}

function toIdlePackage(item) {
  return {
    ...item,
    selected: false,
    status: 'idle',
    lastAction: '',
    failureKind: '',
    failureDetail: '',
    failurePhase: ''
  };
}

function nowLabel(locale) {
  return formatTimeLabel(new Date(), locale);
}

function formatLogLine(line, locale) {
  return `[${nowLabel(locale)}] ${line}`;
}

function matchesPackage(item, query) {
  const needle = query.trim().toLowerCase();
  if (!needle) {
    return true;
  }

  return [item.name, item.id, item.installedVersion, item.availableVersion, item.source]
    .join(' ')
    .toLowerCase()
    .includes(needle);
}

function packageInitial(name) {
  return String(name || '?').trim().slice(0, 1).toUpperCase();
}

function statusLabel(status, t) {
  if (status === 'running') return t('status.running');
  if (status === 'success') return t('status.success');
  if (status === 'failed') return t('status.failed');
  return t('status.idle');
}

function isPackageSelectable(item) {
  // A completed (success) upgrade is no longer a valid target — re-running it
  // just makes winget report "no applicable upgrade". It drops off the list on
  // the next refresh anyway. Failed items stay selectable so they can be retried.
  return item.idResolutionStatus !== 'unresolved' && item.status !== 'success';
}

function failureKindFor(item) {
  return item.failureKind || 'generic';
}

function failureKindLabel(kind, t) {
  return t(`failure.kind.${kind || 'generic'}`);
}

function failureAdviceFor(kind, t, params) {
  return t(`failure.advice.${kind || 'generic'}`, params);
}

function failureLabelFor(item, t) {
  if (item.lastAction === 'uninstall') {
    return t('failure.kind.uninstall');
  }

  if (item.lastAction === 'reinstall') {
    return t('failure.kind.reinstall');
  }

  if (item.lastAction === 'force-install') {
    return t('failure.kind.force-install');
  }

  return failureKindLabel(failureKindFor(item), t);
}

function failureAdviceForItem(item, t) {
  if (item.lastAction === 'uninstall') {
    return t('failure.advice.uninstall');
  }

  if (item.lastAction === 'reinstall') {
    if (item.failurePhase === 'precheck') {
      return t(
        failureKindFor(item) === 'hash'
          ? 'failure.advice.reinstall-precheck-hash'
          : 'failure.advice.reinstall-precheck'
      );
    }

    return t(
      item.failurePhase === 'install'
        ? 'failure.advice.reinstall-install'
        : 'failure.advice.reinstall-uninstall'
    );
  }

  if (item.lastAction === 'force-install') {
    return t('failure.advice.force-install');
  }

  return failureAdviceFor(failureKindFor(item), t, { id: item.id });
}

function statusTextFor(item, t) {
  if (item.idResolutionStatus === 'unresolved') {
    return t('status.needsAttention');
  }

  if (item.status === 'failed') {
    return failureLabelFor(item, t);
  }

  return statusLabel(item.status, t);
}

function statusDetailFor(item, t) {
  if (item.idResolutionStatus === 'unresolved') {
    return t('status.idResolutionDetail', { id: item.id });
  }

  if (item.status !== 'failed') {
    return '';
  }

  const kind = failureKindFor(item);
  const detail = String(item.failureDetail ?? '').trim();
  const advice = failureAdviceForItem(item, t);

  return [failureLabelFor(item, t), detail, advice].filter(Boolean).join('\n');
}

function statusClassNameFor(item, detail) {
  const classes = ['status-cell'];

  if (detail) {
    classes.push('has-detail');
  }

  if (item.idResolutionStatus === 'unresolved') {
    classes.push('needs-attention', 'failure-id-resolution');
  } else if (item.status === 'failed') {
    classes.push(`failure-${failureKindFor(item)}`);
  }

  return classes.join(' ');
}

function StatusIcon({ status, t }) {
  if (status === 'running') {
    return <Loader2 className="status-icon spin" aria-label={t('status.running')} />;
  }
  if (status === 'success') {
    return <CheckCircle2 className="status-icon success" aria-label={t('status.success')} />;
  }
  if (status === 'failed') {
    return <CircleAlert className="status-icon failed" aria-label={t('status.failed')} />;
  }
  return <span className="status-dot idle" aria-label={t('status.idle')} />;
}

function StatusCell({ item, t }) {
  const label = statusTextFor(item, t);
  const detail = statusDetailFor(item, t);

  return (
    <div
      className={statusClassNameFor(item, detail)}
      title={detail ? undefined : label}
      data-detail={detail || undefined}
      tabIndex={detail ? 0 : undefined}
      aria-label={detail ? `${label}: ${detail}` : label}
    >
      <StatusIcon status={item.status} t={t} />
      <span>{label}</span>
    </div>
  );
}

function SelectAllCheckbox({ checked, indeterminate, disabled, onChange, t }) {
  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <label className="select-all-header">
      <input
        ref={inputRef}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        aria-label={t('aria.selectAllVisible')}
      />
      <span>{t('table.select')}</span>
    </label>
  );
}

function WindowControls({ t }) {
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    windowApi.isMaximized().then(setMaximized);
    return windowApi.onMaximizedChange(setMaximized);
  }, []);

  return (
    <div className="window-controls" aria-label={t('aria.windowControls')}>
      <button className="window-button" onClick={() => windowApi.minimize()} aria-label={t('aria.minimize')}>
        <Minus size={15} />
      </button>
      <button
        className="window-button"
        onClick={async () => setMaximized(await windowApi.toggleMaximize())}
        aria-label={maximized ? t('aria.restore') : t('aria.maximize')}
      >
        {maximized ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
      </button>
      <button className="window-button close" onClick={() => windowApi.close()} aria-label={t('aria.close')}>
        <X size={16} />
      </button>
    </div>
  );
}

function BrandLogo({ compact = false }) {
  return (
    <img
      className={compact ? 'brand-logo compact' : 'brand-logo'}
      src={logoUrl}
      alt=""
      aria-hidden="true"
    />
  );
}

function ProgressBanner({ active, label, progress, queue, operation, t }) {
  const isDeterminate = typeof progress === 'number';
  const current = queue?.current;
  const packageLabel = current
    ? t('progress.current', { position: queue.position, total: queue.total, name: current.name || current.id })
    : t('progress.preparing');
  const version = current?.installedVersion
    ? `${current.installedVersion}${operation !== 'uninstall' && current.availableVersion ? ` → ${current.availableVersion}` : ''}`
    : '';

  return (
    <div className="progress-banner" data-active={active} role="status" aria-live="polite">
      <div className="progress-copy">
        <span className={queue ? 'current-package' : ''} title={queue ? packageLabel : label}>
          {active ? <Loader2 size={15} className="spin" aria-hidden="true" /> : <CheckCircle2 size={15} aria-hidden="true" />}
          {queue ? <><span className="operation-label">{t(`progress.action.${operation}`)}</span><strong>{packageLabel}</strong></> : label}
        </span>
        {isDeterminate ? <strong>{Math.min(progress, 100)}%</strong> : null}
      </div>
      <div className="progress-detail">
        <span className="package-detail mono" title={current ? `${current.id} · ${version}` : ''}>
          {current?.id}{version ? <> · <span className="current-package-version">{version}</span></> : null}
        </span>
        {queue ? <span className="queue-completed" title={t('progress.completed', { completed: queue.completed, total: queue.total })}>
          {t('progress.count', { completed: queue.completed, total: queue.total })}
        </span> : null}
      </div>
      <div
        className={isDeterminate ? 'progress-track determinate' : 'progress-track'}
        role="progressbar"
        aria-label={queue ? t('progress.queue') : label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={isDeterminate ? progress : undefined}
        aria-hidden={!active}
      >
        <span style={isDeterminate ? { width: `${Math.min(progress, 100)}%` } : undefined} />
      </div>
    </div>
  );
}

function NativeOnlyScreen({ t }) {
  return (
    <div className="desktop-app">
      <header className="titlebar">
        <div className="titlebar-drag">
          <div className="titlebar-brand">
            <BrandLogo compact />
            <span>Winget GUI</span>
          </div>
        </div>
        <WindowControls t={t} />
      </header>
      <main className="native-only">
        <div className="native-only-panel">
          <div className="native-only-icon">
            <AppWindow size={34} />
          </div>
          <h1>{t('native.title')}</h1>
          <p>{t('native.body')}</p>
          <code>npm start</code>
        </div>
      </main>
    </div>
  );
}

function SortableHeader({ label, sortKey, sort, onSort }) {
  const active = sort.key === sortKey;
  const indicator = active ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : '';
  return (
    <th
      className="sortable-header"
      aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'}
      onClick={() => onSort(sortKey)}
    >
      {label}
      {indicator}
    </th>
  );
}

export default function App() {
  const [languagePreference, setLanguagePreference] = useState(readStoredLanguagePreference);
  const [systemLanguages, setSystemLanguages] = useState(browserLanguageSource);
  const resolvedLocale = useMemo(
    () => resolveLocalePreference(languagePreference, systemLanguages),
    [languagePreference, systemLanguages]
  );
  const translator = useMemo(() => createTranslator(resolvedLocale), [resolvedLocale]);
  const { locale: activeLocale, t } = translator;
  const localeRef = useRef(activeLocale);
  const tRef = useRef(t);
  const lastSelectedId = useRef(null);
  const shortcutsRef = useRef({});
  // Options start at their defaults, so the cache is read with those.
  const [initialCache] = useState(() =>
    readListCache({ includeUnknown: false, includePinned: false })
  );
  const [packages, setPackages] = useState(() =>
    (initialCache?.packages ?? []).map(toIdlePackage)
  );
  // True while the table shows the previous launch's list and the first
  // refresh has not finished yet.
  const [showingCached, setShowingCached] = useState(
    () => (initialCache?.packages.length ?? 0) > 0
  );
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeOperation, setActiveOperation] = useState(null);
  const [uninstallTarget, setUninstallTarget] = useState([]);
  const [reinstallTarget, setReinstallTarget] = useState([]);
  const [forceInstallTarget, setForceInstallTarget] = useState([]);
  const [elevating, setElevating] = useState(false);
  const [isElevated, setIsElevated] = useState(false);
  const [lastLoadedAt, setLastLoadedAt] = useState('');
  const [listMeta, setListMeta] = useState(() =>
    initialCache
      ? {
          ...emptyListMeta,
          declaredUpgradeCount: initialCache.declaredUpgradeCount,
          unknownVersionCount: initialCache.unknownVersionCount,
          parsedCount: initialCache.packages.length
        }
      : emptyListMeta
  );
  const [activeQueueIds, setActiveQueueIds] = useState([]);
  const [options, setOptions] = useState({
    silent: true,
    includeUnknown: false,
    includePinned: false,
    ignoreHash: false,
    force: false
  });
  const [sort, setSort] = useState({ key: null, dir: 'asc' });

  useEffect(() => {
    localeRef.current = activeLocale;
    tRef.current = t;
    if (typeof document !== 'undefined') {
      document.documentElement.lang = activeLocale;
      document.title = t('app.title');
    }
  }, [activeLocale, t]);

  useEffect(() => {
    let cancelled = false;

    window.localeApi?.getSystemLocale?.()
      .then((systemLocale) => {
        if (cancelled) {
          return;
        }

        setSystemLanguages([systemLocale, ...browserLanguageSource()].filter(Boolean));
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    appApi.isElevated()
      .then((value) => {
        if (!cancelled) {
          setIsElevated(Boolean(value));
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, []);

  const optionTooltips = useMemo(
    () => ({
      silent: t('tooltips.silent'),
      includeUnknown: t('tooltips.includeUnknown'),
      includePinned: t('tooltips.includePinned'),
      ignoreHash: t('tooltips.ignoreHash'),
      force: t('tooltips.force')
    }),
    [t]
  );

  const addLog = useCallback((entry) => {
    const isTerminalEntry = entry && typeof entry === 'object';
    const text = isTerminalEntry ? entry.text : entry;
    const replace = Boolean(isTerminalEntry && entry.replace);
    const cleaned = String(text ?? '').trim();
    if (!cleaned) {
      return;
    }
    logStore.addEntry(formatLogLine(cleaned, localeRef.current), replace);
  }, []);

  useEffect(() => {
    shortcutsRef.current = { refreshList, selectAllVisible };
  });

  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === 'F5') {
        event.preventDefault();
        shortcutsRef.current.refreshList?.();
        return;
      }

      if ((event.ctrlKey || event.metaKey) && (event.key === 'a' || event.key === 'A')) {
        const tag = event.target?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          event.preventDefault();
          shortcutsRef.current.selectAllVisible?.();
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const visiblePackages = useMemo(
    () => packages.filter((item) => matchesPackage(item, query)),
    [packages, query]
  );

  const selectedPackages = useMemo(
    () => packages.filter((item) => item.selected && isPackageSelectable(item)),
    [packages]
  );
  const selectableVisiblePackages = useMemo(
    () => visiblePackages.filter((item) => isPackageSelectable(item)),
    [visiblePackages]
  );
  const sortedVisiblePackages = useMemo(() => {
    if (!sort.key) {
      return visiblePackages;
    }
    const factor = sort.dir === 'asc' ? 1 : -1;
    return [...visiblePackages].sort((a, b) => {
      const left = String(a[sort.key] ?? '');
      const right = String(b[sort.key] ?? '');
      return factor * left.localeCompare(right, undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [visiblePackages, sort]);
  const allVisibleSelected =
    selectableVisiblePackages.length > 0 &&
    selectableVisiblePackages.every((item) => item.selected);
  const someVisibleSelected = selectableVisiblePackages.some((item) => item.selected);
  const finishedCount = packages.filter((item) => item.status === 'success').length;
  const failedCount = packages.filter((item) => item.status === 'failed').length;
  const failedUpdates = packages.filter(
    (item) =>
      item.status === 'failed' &&
      item.lastAction !== 'uninstall' &&
      item.lastAction !== 'reinstall' &&
      item.lastAction !== 'force-install' &&
      failureKindFor(item) !== 'install-tech' &&
      // winget rejects user-scope packages from this elevated app every time.
      failureKindFor(item) !== 'user-scope'
  );
  // Upgrades winget could not match to the installed copy (not-found, even
  // after the by-name retry) can be rescued with `winget install --force`,
  // but only through the confirm dialog — never automatically.
  const forceInstallCandidates = packages.filter(
    (item) =>
      item.status === 'failed' &&
      item.idResolutionStatus !== 'unresolved' &&
      (item.lastAction === 'force-install' ||
        (item.lastAction === 'upgrade' && failureKindFor(item) === 'not-found'))
  );
  const failedUninstalls = packages.filter(
    (item) => item.status === 'failed' && item.lastAction === 'uninstall'
  );
  // install-tech failures can only be fixed by uninstall-then-install; failed
  // reinstalls stay here so they can be retried through the same flow.
  const reinstallableFailures = packages.filter(
    (item) =>
      item.status === 'failed' &&
      item.lastAction !== 'uninstall' &&
      (failureKindFor(item) === 'install-tech' || item.lastAction === 'reinstall')
  );
  const reinstallCandidates = reinstallableFailures.filter(
    (item) => !selfUpdatingPackageIds.has(item.id)
  );
  const pendingCount = Math.max(packages.length - finishedCount - failedCount, 0);
  const wingetCount = listMeta.declaredUpgradeCount ?? packages.length;
  const unknownVersionCount = listMeta.unknownVersionCount ?? 0;
  const queue = getQueueProgress(packages, activeQueueIds);
  const running = Boolean(activeOperation);
  const busy = loading || running || elevating;
  const progressActive = loading || running || elevating;
  const progressLabel = elevating
    ? t('progress.elevating')
    : running
      ? activeOperation === 'uninstall'
        ? t('progress.uninstalling')
        : activeOperation === 'reinstall'
          ? t('progress.reinstalling')
          : activeOperation === 'force-install'
            ? t('progress.forceInstalling')
            : t('progress.updating')
      : loading ? t('progress.syncing') : t('progress.ready');
  const requiresAdminFailure = packages.some(
    (item) => item.status === 'failed' && failureKindFor(item) === 'requires-admin'
  );
  const countAlert = listMeta.countMismatch
    ? t('alerts.countMismatch', { wingetCount, displayedCount: packages.length })
    : unknownVersionCount > 0 && !options.includeUnknown
      ? t('alerts.unknownHidden', { count: unknownVersionCount })
      : '';
  const failureSummary = useMemo(() => {
    const failedPackages = packages.filter((item) => item.status === 'failed');
    if (failedPackages.length === 0) {
      return '';
    }

    const counts = failedPackages.reduce((accumulator, item) => {
      const kind =
        item.lastAction === 'uninstall'
          ? 'uninstall'
          : item.lastAction === 'reinstall' || item.lastAction === 'force-install'
            ? item.lastAction
            : failureKindFor(item);
      accumulator[kind] = (accumulator[kind] ?? 0) + 1;
      return accumulator;
    }, {});
    const summary = Object.entries(counts)
      .map(([kind, count]) => t(`failure.summary.${kind}`, { count }))
      .join(', ');

    return t('alerts.failureSummary', { count: failedPackages.length, summary });
  }, [packages, t]);

  useEffect(() => {
    if (!api) {
      return undefined;
    }

    const unsubscribe = [
      api.onLog(addLog),
      api.onPackageStart((item) => {
        setPackages((current) =>
          current.map((pkg) =>
            pkg.id === item.id
              ? {
                  ...pkg,
                  status: 'running',
                  lastAction: item.operation || activeOperation || 'upgrade',
                  failureKind: '',
                  failureDetail: '',
                  failurePhase: ''
                }
              : pkg
          )
        );
      }),
      api.onPackageComplete((result) => {
        setPackages((current) =>
          current.map((pkg) =>
            pkg.id === result.id
              ? {
                  ...pkg,
                  selected: false,
                  status: result.ok ? 'success' : 'failed',
                  lastAction: result.operation || pkg.lastAction || 'upgrade',
                  failureKind: result.ok ? '' : result.failureKind || 'generic',
                  failureDetail: result.ok ? '' : String(result.failureDetail ?? '').trim(),
                  failurePhase: result.ok ? '' : result.phase || ''
                }
              : pkg
          )
        );
      }),
      api.onQueueComplete((results) => {
        const removedIds = new Set(
          (Array.isArray(results) ? results : [])
            .filter((result) => result.operation === 'uninstall' && result.ok)
            .map((result) => result.id)
        );
        if (removedIds.size > 0) {
          setPackages((current) => current.filter((pkg) => !removedIds.has(pkg.id)));
        }
        setActiveOperation(null);
        setActiveQueueIds([]);
      })
    ];

    refreshList();

    return () => unsubscribe.forEach((dispose) => dispose());
  }, []);

  useEffect(() => {
    if (!api || !lastLoadedAt || busy) {
      return;
    }

    refreshList();
  }, [options.includeUnknown, options.includePinned]);

  async function refreshList({ force = false } = {}) {
    if ((!force && busy) || !api) {
      return;
    }

    setLoading(true);
    addLog(tRef.current('logs.fetchList'));
    try {
      const result = await api.listUpgrades({
        includeUnknown: options.includeUnknown,
        includePinned: options.includePinned
      });
      const nextPackages = Array.isArray(result.packages) ? result.packages : [];
      setPackages(nextPackages.map(toIdlePackage));
      setShowingCached(false);
      setActiveQueueIds([]);
      const nextMeta = {
        declaredUpgradeCount:
          typeof result.declaredUpgradeCount === 'number' ? result.declaredUpgradeCount : null,
        unknownVersionCount:
          typeof result.unknownVersionCount === 'number' ? result.unknownVersionCount : 0,
        parsedCount: typeof result.parsedCount === 'number' ? result.parsedCount : nextPackages.length,
        countMismatch: Boolean(result.countMismatch),
        wingetMissing: Boolean(result.wingetMissing)
      };
      setListMeta(nextMeta);
      setLastLoadedAt(nowLabel(localeRef.current));
      if (result.ok && !result.wingetMissing) {
        writeListCache({ packages: nextPackages, listMeta: nextMeta, options, savedAt: Date.now() });
      }
      if (result.wingetMissing) {
        addLog(tRef.current('logs.wingetMissing'));
      } else if (!result.ok) {
        addLog(tRef.current('logs.listExitCode', { code: result.code }));
      }
      if (!result.wingetMissing && nextPackages.length === 0) {
        addLog(tRef.current('logs.noUpdates'));
      }
      if (result.countMismatch) {
        addLog(
          tRef.current('logs.countMismatch', {
            wingetCount: result.declaredUpgradeCount,
            displayedCount: nextPackages.length
          })
        );
      }
      if (result.unknownVersionCount > 0 && !options.includeUnknown) {
        addLog(tRef.current('logs.unknownVersions', { count: result.unknownVersionCount }));
      }
    } catch (error) {
      addLog(error.message);
      setListMeta(emptyListMeta);
      // Never leave a stale list looking current after a failed refresh.
      if (showingCached) {
        setPackages([]);
        setShowingCached(false);
      }
    } finally {
      setLoading(false);
    }
  }

  function toggleSelected(id) {
    if (busy) {
      return;
    }
    setPackages((current) =>
      current.map((item) =>
        item.id === id && isPackageSelectable(item)
          ? { ...item, selected: !item.selected }
          : item
      )
    );
  }

  // Selects every selectable row shown between the anchor (previous click) and
  // the shift-clicked target, inclusive — the usual file-list range behavior.
  function selectRange(anchorId, targetId) {
    const anchorIndex = sortedVisiblePackages.findIndex((item) => item.id === anchorId);
    const targetIndex = sortedVisiblePackages.findIndex((item) => item.id === targetId);

    if (anchorIndex === -1 || targetIndex === -1) {
      toggleSelected(targetId);
      return;
    }

    const [start, end] =
      anchorIndex <= targetIndex ? [anchorIndex, targetIndex] : [targetIndex, anchorIndex];
    const rangeIds = new Set(
      sortedVisiblePackages
        .slice(start, end + 1)
        .filter(isPackageSelectable)
        .map((item) => item.id)
    );

    setPackages((current) =>
      current.map((item) => (rangeIds.has(item.id) ? { ...item, selected: true } : item))
    );
  }

  function handleRowClick(event, id) {
    if (busy) {
      return;
    }

    if (event.shiftKey && lastSelectedId.current && lastSelectedId.current !== id) {
      // Shift-click selects from the anchor (the last plain click) to here, and
      // leaves the anchor fixed — so repeated shift-clicks keep extending the
      // range from that same point, like a file list.
      window.getSelection?.()?.removeAllRanges();
      selectRange(lastSelectedId.current, id);
      return;
    }

    // A plain click toggles this row and becomes the new anchor.
    toggleSelected(id);
    lastSelectedId.current = id;
  }

  function toggleVisibleSelection() {
    if (busy) {
      return;
    }
    const visibleIds = new Set(selectableVisiblePackages.map((item) => item.id));
    setPackages((current) =>
      current.map((item) =>
        visibleIds.has(item.id) ? { ...item, selected: !allVisibleSelected } : item
      )
    );
  }

  function selectAllVisible() {
    if (busy) {
      return;
    }
    const visibleIds = new Set(selectableVisiblePackages.map((item) => item.id));
    setPackages((current) =>
      current.map((item) => (visibleIds.has(item.id) ? { ...item, selected: true } : item))
    );
  }

  function toggleSort(key) {
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key, dir: 'asc' }
    );
  }

  function updateLanguagePreference(nextPreference) {
    if (!languagePreferences.includes(nextPreference)) {
      return;
    }

    setLanguagePreference(nextPreference);
    writeStoredLanguagePreference(nextPreference);
  }

  function updateOption(key) {
    if (busy) {
      return;
    }

    setOptions((current) => ({ ...current, [key]: !current[key] }));
    if (key === 'includeUnknown' || key === 'includePinned') {
      addLog(tRef.current('logs.optionsChanged'));
    }
  }

  async function runUpdates(ids) {
    if (ids.length === 0 || busy || !api) {
      return;
    }

    const idSet = new Set(ids);
    setActiveOperation('upgrade');
    setActiveQueueIds(ids);
    setPackages((current) =>
      current.map((item) =>
        idSet.has(item.id)
          ? { ...item, status: 'idle', lastAction: 'upgrade', failureKind: '', failureDetail: '', failurePhase: '' }
          : item
      )
    );
    addLog(tRef.current('logs.updateStart', { count: ids.length }));

    try {
      await api.upgradeSelected(ids, options);
      addLog(tRef.current('logs.updateComplete'));
    } catch (error) {
      addLog(error.message);
    } finally {
      setActiveOperation(null);
      setActiveQueueIds([]);
    }
  }

  function runSelectedUpdates() {
    runUpdates(selectedPackages.map((item) => item.id));
  }

  function retryFailedUpdates() {
    runUpdates(
      failedUpdates
        .filter(isPackageSelectable)
        .map((item) => item.id)
    );
  }

  async function runUninstalls(ids) {
    if (ids.length === 0 || busy || !api) {
      return;
    }

    const idSet = new Set(ids);
    setActiveOperation('uninstall');
    setActiveQueueIds(ids);
    setPackages((current) =>
      current.map((item) =>
        idSet.has(item.id)
          ? { ...item, status: 'idle', lastAction: 'uninstall', failureKind: '', failureDetail: '', failurePhase: '' }
          : item
      )
    );
    addLog(tRef.current('logs.uninstallStart', { count: ids.length }));

    try {
      const results = await api.uninstallSelected(ids, { silent: options.silent });
      addLog(tRef.current('logs.uninstallComplete'));
      if (Array.isArray(results) && results.length > 0 && results.every((result) => result.ok)) {
        await refreshList({ force: true });
      }
    } catch (error) {
      addLog(error.message);
    } finally {
      setActiveOperation(null);
      setActiveQueueIds([]);
    }
  }

  function requestUninstall() {
    if (selectedPackages.length === 0 || busy) {
      return;
    }

    setUninstallTarget(
      selectedPackages.map(({ id, name }) => ({ id, name }))
    );
  }

  function confirmUninstall() {
    const ids = uninstallTarget.map((item) => item.id);
    setUninstallTarget([]);
    runUninstalls(ids);
  }

  function retryFailedUninstalls() {
    setUninstallTarget(failedUninstalls.map(({ id, name }) => ({ id, name })));
  }

  async function runReinstalls(ids) {
    if (ids.length === 0 || busy || !api?.reinstallSelected) {
      return;
    }

    const idSet = new Set(ids);
    setActiveOperation('reinstall');
    setActiveQueueIds(ids);
    setPackages((current) =>
      current.map((item) =>
        idSet.has(item.id)
          ? { ...item, status: 'idle', lastAction: 'reinstall', failureKind: '', failureDetail: '', failurePhase: '' }
          : item
      )
    );
    addLog(tRef.current('logs.reinstallStart', { count: ids.length }));

    try {
      const results = await api.reinstallSelected(ids, { silent: options.silent, force: options.force });
      addLog(tRef.current('logs.reinstallComplete'));
      if (Array.isArray(results) && results.length > 0 && results.every((result) => result.ok)) {
        await refreshList({ force: true });
      }
    } catch (error) {
      addLog(error.message);
    } finally {
      setActiveOperation(null);
      setActiveQueueIds([]);
    }
  }

  function requestReinstall() {
    if (reinstallCandidates.length === 0 || busy) {
      return;
    }

    for (const item of reinstallableFailures) {
      if (selfUpdatingPackageIds.has(item.id)) {
        addLog(tRef.current('logs.reinstallExcluded', { name: item.name || item.id }));
      }
    }

    setReinstallTarget(reinstallCandidates.map(({ id, name }) => ({ id, name })));
  }

  function confirmReinstall() {
    const ids = reinstallTarget.map((item) => item.id);
    setReinstallTarget([]);
    runReinstalls(ids);
  }

  async function runForceInstalls(ids) {
    if (ids.length === 0 || busy || !api?.forceInstallSelected) {
      return;
    }

    const idSet = new Set(ids);
    setActiveOperation('force-install');
    setActiveQueueIds(ids);
    setPackages((current) =>
      current.map((item) =>
        idSet.has(item.id)
          ? { ...item, status: 'idle', lastAction: 'force-install', failureKind: '', failureDetail: '', failurePhase: '' }
          : item
      )
    );
    addLog(tRef.current('logs.forceInstallStart', { count: ids.length }));

    try {
      const results = await api.forceInstallSelected(ids, { silent: options.silent });
      addLog(tRef.current('logs.forceInstallComplete'));
      if (Array.isArray(results) && results.length > 0 && results.every((result) => result.ok)) {
        await refreshList({ force: true });
      }
    } catch (error) {
      addLog(error.message);
    } finally {
      setActiveOperation(null);
      setActiveQueueIds([]);
    }
  }

  function requestForceInstall() {
    if (forceInstallCandidates.length === 0 || busy) {
      return;
    }

    setForceInstallTarget(forceInstallCandidates.map(({ id, name, source }) => ({ id, name, source })));
  }

  function confirmForceInstall() {
    const ids = forceInstallTarget.map((item) => item.id);
    setForceInstallTarget([]);
    runForceInstalls(ids);
  }

  async function cancelUpdates() {
    await api.cancelUpgrade();
    addLog(tRef.current('logs.cancelRequested'));
    setActiveOperation(null);
    setActiveQueueIds([]);
  }

  async function restartAsAdmin() {
    if (busy || isElevated) {
      return;
    }

    setElevating(true);
    addLog(tRef.current('logs.elevationRequested'));

    try {
      const result = await appApi.restartElevated();

      if (result?.alreadyElevated) {
        setIsElevated(true);
        setElevating(false);
        addLog(tRef.current('logs.alreadyElevated'));
        return;
      }

      if (!result?.ok) {
        const message = result?.message || result?.code || 'unknown';
        addLog(tRef.current('logs.elevationFailed', { message }));
        setElevating(false);
      }
    } catch (error) {
      addLog(tRef.current('logs.elevationFailed', { message: error.message }));
      setElevating(false);
    }
  }

  if (!hasNativeApi) {
    return <NativeOnlyScreen t={t} />;
  }

  return (
    <div className="desktop-app">
      <header className="titlebar">
        <div className="titlebar-drag">
          <div className="titlebar-brand">
            <BrandLogo compact />
            <span>Winget GUI</span>
          </div>
        </div>
        <WindowControls t={t} />
      </header>

      <div className="app-shell">
        <aside className="sidebar">
          <div className="sidebar-header">
            <BrandLogo />
            <span className="sidebar-kicker">{t('sidebar.kicker')}</span>
            <h1>{t('sidebar.title')}</h1>
          </div>

          <section className="summary-panel" aria-label={t('aria.updateSummary')}>
            <div className="summary-row primary">
              <span>{t('summary.wingetCount')}</span>
              <strong>{wingetCount}</strong>
            </div>
            <div className="summary-row">
              <span>{t('summary.displayed')}</span>
              <strong>{packages.length}</strong>
            </div>
            <div className="summary-row">
              <span>{t('summary.selected')}</span>
              <strong>{selectedPackages.length}</strong>
            </div>
            <div className="summary-row">
              <span>{t('summary.pending')}</span>
              <strong>{pendingCount}</strong>
            </div>
            <div className="summary-row">
              <span>{t('summary.completed')}</span>
              <strong>{finishedCount}</strong>
            </div>
            <div className="summary-row">
              <span>{t('summary.failed')}</span>
              <strong>{failedCount}</strong>
            </div>
            {unknownVersionCount > 0 ? (
              <div className="summary-row subtle">
                <span>{t('summary.unknownVersion')}</span>
                <strong>{unknownVersionCount}</strong>
              </div>
            ) : null}
          </section>

          <section className="option-panel" id="options" aria-label={t('aria.updateOptions')}>
            <div className="panel-title">
              <Settings2 size={16} />
              <span>{t('options.title')}</span>
            </div>
            <label className="language-control">
              <span>{t('language.title')}</span>
              <select
                value={languagePreference}
                onChange={(event) => updateLanguagePreference(event.target.value)}
              >
                {languagePreferences.map((preference) => (
                  <option key={preference} value={preference}>
                    {t(`language.${preference}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="check-option" data-tooltip={optionTooltips.silent}>
              <input
                type="checkbox"
                checked={options.silent}
                onChange={() => updateOption('silent')}
                disabled={busy}
              />
              <span>{t('options.silent')} <em>(--silent)</em></span>
            </label>
            <label className="check-option" data-tooltip={optionTooltips.includeUnknown}>
              <input
                type="checkbox"
                checked={options.includeUnknown}
                onChange={() => updateOption('includeUnknown')}
                disabled={busy}
              />
              <span>{t('options.includeUnknown')} <em>(--include-unknown)</em></span>
            </label>
            <label className="check-option" data-tooltip={optionTooltips.includePinned}>
              <input
                type="checkbox"
                checked={options.includePinned}
                onChange={() => updateOption('includePinned')}
                disabled={busy}
              />
              <span>{t('options.includePinned')} <em>(--include-pinned)</em></span>
            </label>
            <label className="check-option" data-tooltip={optionTooltips.ignoreHash}>
              <input
                type="checkbox"
                checked={options.ignoreHash}
                onChange={() => updateOption('ignoreHash')}
                disabled={busy}
              />
              <span>{t('options.ignoreHash')} <em>(--ignore-security-hash)</em></span>
            </label>
            <label className="check-option" data-tooltip={optionTooltips.force}>
              <input
                type="checkbox"
                checked={options.force}
                onChange={() => updateOption('force')}
                disabled={busy}
              />
              <span>{t('options.force')} <em>(--force)</em></span>
            </label>
          </section>

          <div className="sidebar-footer">
            <span>{t('summary.lastLoaded')}</span>
            <strong>{lastLoadedAt || '-'}</strong>
          </div>
        </aside>

        <main className="workspace">
          <section className="workspace-header" id="updates">
            <div>
              <div className="heading-row">
                <h2>{t('workspace.title')}</h2>
                {showingCached && initialCache ? (
                  <div className="count-alert" role="status">
                    <RefreshCw size={15} className={loading ? 'spin' : ''} />
                    <span>
                      {t('alerts.cachedList', {
                        time: formatDateTimeLabel(new Date(initialCache.savedAt), activeLocale)
                      })}
                    </span>
                  </div>
                ) : null}
                {countAlert && !progressActive ? (
                  <div className="count-alert" role="status">
                    <CircleAlert size={15} />
                    <span>{countAlert}</span>
                  </div>
                ) : null}
                {failureSummary && !progressActive ? (
                  <div className="failure-alert" role="status">
                    <CircleAlert size={15} />
                    <span>{failureSummary}</span>
                  </div>
                ) : null}
              </div>
              <p>
                {t('workspace.subtitle', { wingetCount, displayedCount: packages.length })}
              </p>
            </div>
            <div className="header-actions">
              <button className="button secondary" onClick={refreshList} disabled={busy}>
                <RefreshCw size={17} className={loading ? 'spin' : ''} />
                {t('actions.refresh')}
              </button>
              {!isElevated ? (
                <button
                  className={requiresAdminFailure ? 'button warning' : 'button secondary'}
                  onClick={restartAsAdmin}
                  disabled={busy}
                  title={t('tooltips.restartAsAdmin')}
                >
                  <ShieldAlert size={17} />
                  {elevating ? t('actions.elevating') : t('actions.restartAsAdmin')}
                </button>
              ) : null}
              {failedUpdates.length > 0 && !busy ? (
                <button className="button secondary" onClick={retryFailedUpdates}>
                  <RefreshCw size={17} />
                  {t('actions.retryFailed')} ({failedUpdates.length})
                </button>
              ) : null}
              {failedUninstalls.length > 0 && !busy ? (
                <button className="button secondary" onClick={retryFailedUninstalls}>
                  <RefreshCw size={17} />
                  {t('actions.retryFailedUninstall')} ({failedUninstalls.length})
                </button>
              ) : null}
              {reinstallCandidates.length > 0 && !busy ? (
                <button
                  className="button warning"
                  onClick={requestReinstall}
                  title={t('tooltips.reinstall')}
                >
                  <RotateCcw size={17} />
                  {t('actions.reinstall')} ({reinstallCandidates.length})
                </button>
              ) : null}
              {forceInstallCandidates.length > 0 && !busy ? (
                <button
                  className="button warning"
                  onClick={requestForceInstall}
                  title={t('tooltips.forceInstall')}
                >
                  <Download size={17} />
                  {t('actions.forceInstall')} ({forceInstallCandidates.length})
                </button>
              ) : null}
              <button
                className="button uninstall-trigger"
                onClick={requestUninstall}
                disabled={selectedPackages.length === 0 || busy}
              >
                <Trash2 size={17} />
                {t('actions.uninstallSelected')}
                {selectedPackages.length > 0 ? ` (${selectedPackages.length})` : ''}
              </button>
              <button
                className="button primary"
                onClick={runSelectedUpdates}
                disabled={selectedPackages.length === 0 || busy}
              >
                <Download size={17} />
                {t('actions.updateSelected')}
                {selectedPackages.length > 0 ? ` (${selectedPackages.length})` : ''}
              </button>
            </div>
          </section>

          <div className="operation-progress">
            <ProgressBanner
              active={progressActive}
              label={progressLabel}
              progress={running ? queue.percent : null}
              queue={running ? queue : null}
              operation={activeOperation}
              t={t}
            />
            <button
              className="button danger progress-cancel"
              onClick={cancelUpdates}
              disabled={!running && !loading}
              aria-hidden={!running && !loading}
              style={{ visibility: running || loading ? 'visible' : 'hidden' }}
            >
              <X size={17} />
              {t('actions.cancel')}
            </button>
          </div>

          <section className="command-strip" aria-label={t('aria.listTools')}>
            <div className="search-field">
              <Search size={16} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('command.searchPlaceholder')}
                disabled={busy}
              />
            </div>
            <div className="list-count">
              <LayoutList size={17} />
              <span>
                {t('command.visibleCount', {
                  visibleCount: visiblePackages.length,
                  totalCount: packages.length
                })}
              </span>
            </div>
          </section>

          <section className="table-region" aria-label={t('aria.updateList')}>
            <table>
              <thead>
                <tr>
                  <th className="select-column">
                    <SelectAllCheckbox
                      checked={allVisibleSelected}
                      indeterminate={someVisibleSelected && !allVisibleSelected}
                      disabled={selectableVisiblePackages.length === 0 || busy}
                      onChange={toggleVisibleSelection}
                      t={t}
                    />
                  </th>
                  <SortableHeader label={t('table.app')} sortKey="name" sort={sort} onSort={toggleSort} />
                  <SortableHeader label={t('table.packageId')} sortKey="id" sort={sort} onSort={toggleSort} />
                  <SortableHeader label={t('table.current')} sortKey="installedVersion" sort={sort} onSort={toggleSort} />
                  <SortableHeader label={t('table.update')} sortKey="availableVersion" sort={sort} onSort={toggleSort} />
                  <SortableHeader label={t('table.source')} sortKey="source" sort={sort} onSort={toggleSort} />
                  <th>{t('table.status')}</th>
                </tr>
              </thead>
              <tbody>
                {sortedVisiblePackages.map((item) => (
                  <tr
                    key={item.id}
                    className={[
                      item.selected ? 'selected-row' : '',
                      running && queue.current?.id === item.id ? 'row-running' : '',
                      item.idResolutionStatus === 'unresolved' ? 'blocked-row' : '',
                      item.status === 'success' ? 'row-success' : '',
                      item.status === 'failed' ? 'row-failed' : ''
                    ].filter(Boolean).join(' ')}
                    onClick={(event) => handleRowClick(event, item.id)}
                  >
                    <td className="select-column">
                      <input
                        type="checkbox"
                        checked={item.selected}
                        readOnly
                        onClick={(event) => {
                          event.stopPropagation();
                          handleRowClick(event, item.id);
                        }}
                        disabled={busy || !isPackageSelectable(item)}
                        aria-label={t('aria.selectPackage', { name: item.name })}
                      />
                    </td>
                    <td>
                      <div className="package-cell">
                        <span className="package-avatar">{packageInitial(item.name)}</span>
                        <span className="app-name" title={item.name}>{item.name}</span>
                      </div>
                    </td>
                    <td
                      className="mono id-cell"
                      title={
                        item.resolvedFromId
                          ? t('table.resolvedIdTitle', { originalId: item.resolvedFromId, id: item.id })
                          : item.id
                      }
                    >
                      {item.id}
                    </td>
                    <td className="mono muted">{item.installedVersion}</td>
                    <td className="mono available">{item.availableVersion}</td>
                    <td className="muted">{item.source || '-'}</td>
                    <td className="status-column">
                      <StatusCell item={item} t={t} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {visiblePackages.length === 0 ? (
              <div className="empty-state">
                {listMeta.wingetMissing ? (
                  <>
                    <CircleAlert size={30} />
                    <strong>{t('empty.wingetMissingTitle')}</strong>
                    <span>{t('empty.wingetMissingBody')}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={30} />
                    <strong>{t('empty.title')}</strong>
                    <span>{loading ? t('empty.loading') : t('empty.suggestion')}</span>
                  </>
                )}
              </div>
            ) : null}
          </section>

          <LogPanel t={t} />
        </main>
      </div>

      {uninstallTarget.length > 0 ? (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setUninstallTarget([]);
            }
          }}
        >
          <section
            className="uninstall-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="uninstall-dialog-title"
            aria-describedby="uninstall-dialog-description"
          >
            <div className="uninstall-dialog-icon" aria-hidden="true">
              <Trash2 size={23} />
            </div>
            <div className="uninstall-dialog-copy">
              <span className="dialog-kicker">{t('uninstall.kicker')}</span>
              <h2 id="uninstall-dialog-title">
                {t('uninstall.title', { count: uninstallTarget.length })}
              </h2>
              <p id="uninstall-dialog-description">{t('uninstall.description')}</p>
            </div>
            <ul className="uninstall-list">
              {uninstallTarget.slice(0, 4).map((item) => (
                <li key={item.id}>
                  <span>{item.name || item.id}</span>
                  <code>{item.id}</code>
                </li>
              ))}
              {uninstallTarget.length > 4 ? (
                <li className="uninstall-list-more">
                  {t('uninstall.more', { count: uninstallTarget.length - 4 })}
                </li>
              ) : null}
            </ul>
            <div className="uninstall-warning">
              <CircleAlert size={17} />
              <span>{t('uninstall.warning')}</span>
            </div>
            <div className="dialog-actions">
              <button className="button secondary" onClick={() => setUninstallTarget([])}>
                {t('actions.keep')}
              </button>
              <button className="button destructive" onClick={confirmUninstall} autoFocus>
                <Trash2 size={17} />
                {t('actions.confirmUninstall', { count: uninstallTarget.length })}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {reinstallTarget.length > 0 ? (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setReinstallTarget([]);
            }
          }}
        >
          <section
            className="uninstall-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="reinstall-dialog-title"
            aria-describedby="reinstall-dialog-description"
          >
            <div className="uninstall-dialog-icon" aria-hidden="true">
              <RotateCcw size={23} />
            </div>
            <div className="uninstall-dialog-copy">
              <span className="dialog-kicker">{t('reinstall.kicker')}</span>
              <h2 id="reinstall-dialog-title">
                {t('reinstall.title', { count: reinstallTarget.length })}
              </h2>
              <p id="reinstall-dialog-description">{t('reinstall.description')}</p>
            </div>
            <div className="remove-notice" role="note">
              <Trash2 size={18} aria-hidden="true" />
              <strong>{t('reinstall.removeNotice')}</strong>
            </div>
            <ul className="uninstall-list">
              {reinstallTarget.slice(0, 4).map((item) => (
                <li key={item.id}>
                  <span>{item.name || item.id}</span>
                  <code>{item.id}</code>
                </li>
              ))}
              {reinstallTarget.length > 4 ? (
                <li className="uninstall-list-more">
                  {t('uninstall.more', { count: reinstallTarget.length - 4 })}
                </li>
              ) : null}
            </ul>
            <div className="uninstall-warning">
              <CircleAlert size={17} />
              <span>{t('reinstall.warning')}</span>
            </div>
            <div className="dialog-actions">
              <button className="button secondary" onClick={() => setReinstallTarget([])}>
                {t('actions.keep')}
              </button>
              <button className="button warning" onClick={confirmReinstall} autoFocus>
                <RotateCcw size={17} />
                {t('actions.confirmReinstall', { count: reinstallTarget.length })}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {forceInstallTarget.length > 0 ? (
        <div
          className="dialog-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setForceInstallTarget([]);
            }
          }}
        >
          <section
            className="uninstall-dialog"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="force-install-dialog-title"
            aria-describedby="force-install-dialog-description"
          >
            <div className="uninstall-dialog-icon" aria-hidden="true">
              <Download size={23} />
            </div>
            <div className="uninstall-dialog-copy">
              <span className="dialog-kicker">{t('forceInstall.kicker')}</span>
              <h2 id="force-install-dialog-title">
                {t('forceInstall.title', { count: forceInstallTarget.length })}
              </h2>
              <p id="force-install-dialog-description">{t('forceInstall.description')}</p>
            </div>
            <ul className="uninstall-list">
              {forceInstallTarget.slice(0, 4).map((item) => (
                <li key={item.id}>
                  <span>{item.name || item.id}</span>
                  <code>
                    winget install --id {item.id} --exact{item.source ? ` --source ${item.source}` : ''} --force
                  </code>
                </li>
              ))}
              {forceInstallTarget.length > 4 ? (
                <li className="uninstall-list-more">
                  {t('uninstall.more', { count: forceInstallTarget.length - 4 })}
                </li>
              ) : null}
            </ul>
            <div className="uninstall-warning">
              <CircleAlert size={17} />
              <span>{t('forceInstall.warning')}</span>
            </div>
            <div className="dialog-actions">
              <button className="button secondary" onClick={() => setForceInstallTarget([])}>
                {t('actions.keep')}
              </button>
              <button className="button warning" onClick={confirmForceInstall} autoFocus>
                <Download size={17} />
                {t('actions.confirmForceInstall', { count: forceInstallTarget.length })}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
