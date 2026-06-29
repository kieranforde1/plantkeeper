'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: '🌿' },
  { href: '/groups', label: 'Groups', icon: '💧' },
  { href: '/schedule', label: 'Schedule', icon: '📅' },
  { href: '/settings', label: 'Settings', icon: '⚙️' },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <aside
      className="fixed left-0 top-0 h-screen w-60 border-r flex flex-col z-50"
      style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb' }}
    >
      <div className="p-6 border-b" style={{ borderColor: '#e5e7eb' }}>
        <h1 className="text-xl font-bold" style={{ color: 'var(--color-primary-brand)', fontFamily: 'var(--font-plus-jakarta), system-ui' }}>
          🌿 PlantKeeper
        </h1>
      </div>
      <nav className="flex-1 p-4 flex flex-col gap-1">
        {NAV_ITEMS.map(item => {
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors"
              style={{
                background: isActive ? '#7B9E8720' : 'transparent',
                color: isActive ? 'var(--color-primary-brand)' : 'var(--color-muted-text)',
              }}
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
