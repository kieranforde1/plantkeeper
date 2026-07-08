'use client';
import { useState } from 'react';

interface Offender {
  tag: string;
  cls: string;
  width: number;
  right: number;
}

interface Diagnostics {
  innerWidth: number;
  innerHeight: number;
  clientWidth: number;
  scrollWidth: number;
  devicePixelRatio: number;
  visualViewportWidth: number | null;
  visualViewportScale: number | null;
  userAgent: string;
  offenders: Offender[];
}

function collectDiagnostics(): Diagnostics {
  const vw = document.documentElement.clientWidth;
  const offenders = Array.from(document.querySelectorAll('body *'))
    .map(el => ({ el, rect: el.getBoundingClientRect() }))
    .filter(({ el, rect }) => rect.right > vw + 1 && !el.closest('[data-debug-overlay]'))
    .map(({ el, rect }) => ({
      tag: el.tagName,
      cls: (el.className && el.className.toString()).slice(0, 80),
      width: Math.round(rect.width),
      right: Math.round(rect.right),
    }))
    .sort((a, b) => b.right - a.right)
    .slice(0, 8);

  return {
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    clientWidth: document.documentElement.clientWidth,
    scrollWidth: document.documentElement.scrollWidth,
    devicePixelRatio: window.devicePixelRatio,
    visualViewportWidth: window.visualViewport?.width ?? null,
    visualViewportScale: window.visualViewport?.scale ?? null,
    userAgent: navigator.userAgent,
    offenders,
  };
}

export function DebugOverlay() {
  const [open, setOpen] = useState(false);
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);

  function refresh() {
    setDiagnostics(collectDiagnostics());
  }

  function toggle() {
    if (!open) refresh();
    setOpen(o => !o);
  }

  return (
    <div
      data-debug-overlay
      className="fixed z-[9999]"
      style={{ top: 'calc(env(safe-area-inset-top, 0px) + 14px)', right: '10px' }}
    >
      <button
        onClick={toggle}
        className="w-9 h-9 rounded-full text-base flex items-center justify-center shadow-lg"
        style={{ background: 'rgba(0,0,0,0.75)', color: 'white', border: '1px solid rgba(255,255,255,0.3)' }}
        aria-label="Debug info"
      >
        🐞
      </button>

      {open && diagnostics && (
        <div
          className="mt-2 rounded-xl p-3 text-xs overflow-y-auto"
          style={{ background: 'rgba(20,20,20,0.95)', color: '#eee', width: '280px', maxHeight: '70vh' }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="font-semibold">Debug</span>
            <button onClick={refresh} className="px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.15)' }}>
              Refresh
            </button>
          </div>
          <div className="space-y-0.5 font-mono">
            <div>build: {process.env.NEXT_PUBLIC_BUILD_SHA ?? 'unknown'}</div>
            <div>built: {process.env.NEXT_PUBLIC_BUILD_TIME ?? 'unknown'}</div>
            <div>innerWidth: {diagnostics.innerWidth}</div>
            <div>innerHeight: {diagnostics.innerHeight}</div>
            <div>clientWidth: {diagnostics.clientWidth}</div>
            <div style={{ color: diagnostics.scrollWidth > diagnostics.clientWidth ? '#ff6b6b' : '#eee' }}>
              scrollWidth: {diagnostics.scrollWidth}
            </div>
            <div>devicePixelRatio: {diagnostics.devicePixelRatio}</div>
            <div>visualViewport.width: {diagnostics.visualViewportWidth ?? 'n/a'}</div>
            <div>visualViewport.scale: {diagnostics.visualViewportScale ?? 'n/a'}</div>
            <div className="mt-1 break-words opacity-70">{diagnostics.userAgent}</div>
          </div>

          <div className="mt-2 font-semibold">
            Elements past viewport ({diagnostics.offenders.length}):
          </div>
          {diagnostics.offenders.length === 0 ? (
            <div className="opacity-70">none</div>
          ) : (
            <div className="space-y-1 mt-1">
              {diagnostics.offenders.map((o, i) => (
                <div key={i} className="font-mono break-words" style={{ color: '#ff6b6b' }}>
                  {o.tag} w={o.width} right={o.right}
                  <div className="opacity-70">{o.cls}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
