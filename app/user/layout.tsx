'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import Logo from '@/components/Logo';
import { clearStoredUserAuth } from '@/lib/clientAuth';

const userMenuItems = [
  { tab: 'overview', label: 'Dashboard', href: '/user/dashboard?tab=overview', icon: '📊' },
  { tab: 'orders', label: 'My Orders', href: '/user/dashboard?tab=orders', icon: '📦' },
  { tab: 'shipments', label: 'Shipments', href: '/user/dashboard?tab=shipments', icon: '🚚' },
  { tab: 'addresses', label: 'Addresses', href: '/user/dashboard?tab=addresses', icon: '📍' },
  { tab: 'payments', label: 'Payments', href: '/user/dashboard?tab=payments', icon: '💳' },
  { tab: 'settings', label: 'Settings', href: '/user/dashboard?tab=settings', icon: '⚙️' },
];

export default function UserLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');

  useEffect(() => {
    const updateActiveTab = () => {
      const tab = new URLSearchParams(window.location.search).get('tab');
      setActiveTab(userMenuItems.some((item) => item.tab === tab) ? tab || 'overview' : 'overview');
    };
    updateActiveTab();
    window.addEventListener('popstate', updateActiveTab);
    return () => window.removeEventListener('popstate', updateActiveTab);
  }, [pathname]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      clearStoredUserAuth();
      window.location.href = '/';
    }
  };

  return (
    <div className="min-h-screen bg-midnight-950">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-gradient-to-r from-midnight-900/95 to-sapphire-900/95 border-b border-sapphire-500/20 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Logo
              href="/"
              size={40}
              label="STONES LAND"
              tagline="My Account"
              labelClassName="text-h4 font-display text-gradient font-bold"
              taglineClassName="text-xs text-gold-300"
            />

            {/* Desktop Menu */}
            <nav className="hidden lg:flex flex-1 items-center justify-center gap-1 overflow-x-auto">
              {userMenuItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setActiveTab(item.tab)}
                  className={`whitespace-nowrap px-3 py-2 rounded-lg font-semibold text-sm transition-all ${
                    activeTab === item.tab
                      ? 'bg-sapphire-600 text-white'
                      : 'text-midnight-300 hover:text-white hover:bg-sapphire-500/20'
                  }`}
                >
                  <span className="mr-2">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </nav>

            {/* Right Side */}
            <div className="flex items-center gap-4">
              {/* Logout Button */}
              <button
                onClick={handleLogout}
                className="px-4 py-2 bg-rose-500/20 border border-rose-500/30 rounded-lg text-rose-300 hover:bg-rose-500/30 hover:border-rose-500/50 transition-all font-semibold text-sm"
              >
                🚪 Logout
              </button>

              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? 'Close account menu' : 'Open account menu'}
                aria-expanded={isMobileMenuOpen}
                className="lg:hidden p-2 rounded-lg hover:bg-sapphire-500/20 transition-all"
              >
                <span className="text-xl">☰</span>
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {isMobileMenuOpen && (
            <nav className="lg:hidden pb-4 space-y-2 border-t border-sapphire-500/20 pt-4">
              {userMenuItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => {
                    setActiveTab(item.tab);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`block px-4 py-2 rounded-lg font-semibold text-sm transition-all ${
                    activeTab === item.tab
                      ? 'bg-sapphire-600 text-white'
                      : 'text-midnight-300 hover:text-white hover:bg-sapphire-500/20'
                  }`}
                >
                  <span className="mr-2">{item.icon}</span>
                  {item.label}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto">
        {children}
      </main>

      {/* Footer */}
      <footer className="border-t border-sapphire-500/20 bg-midnight-900/50 mt-12 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <p className="text-sm text-midnight-400">
              © 2026 STONES LAND. All rights reserved.
            </p>
            <div className="flex items-center gap-4 text-sm text-midnight-400">
              <button onClick={handleLogout} className="hover:text-sapphire-300 transition-colors">
                Logout
              </button>
              <span>•</span>
              <Link href="/" className="hover:text-sapphire-300 transition-colors">
                Back to Store
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
