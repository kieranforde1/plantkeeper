'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: '🌿' },
  { href: '/groups', label: 'Groups', icon: '💧' },
  { href: '/schedule', label: 'Schedule', icon: '📅' },
  { href: '/settings', label: 'Settings', icon: '⚙️' },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t pb-safe"
      style={{ background: 'var(--color-surface)', borderColor: '#e5e7eb' }}
    >
      <div className="flex">
        {NAV_ITEMS.map(item => {
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className="flex-1 flex flex-col items-center py-2 text-xs gap-0.5 transition-colors"
              style={{ color: isActive ? 'var(--color-primary-brand)' : 'var(--color-muted-text)' }}
            >
              <span className="text-xl">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
