'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useWallet } from '@/hooks/useWallet';

export function Navbar() {
  const pathname = usePathname();
  const { account, isConnected, connect, disconnect } = useWallet();

  const handleConnect = async () => {
    try {
      await connect();
    } catch (error) {
      console.error('Failed to connect:', error);
    }
  };

  const navLinks = [
    { href: '/', label: 'Home' },
    { href: '/draw', label: 'Draw Fortune' },
    { href: '/history', label: 'History' },
  ];

  return (
    <nav className="bg-white/80 backdrop-blur-sm border-b border-[#E8E3D8] sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Logo / Brand */}
          <Link href="/" className="flex items-center gap-2">
            <span className="text-2xl">🍵</span>
            <span className="text-xl font-serif font-bold text-[#8B7355]">
              TeaTable Omikuji
            </span>
          </Link>

          {/* Navigation Links */}
          <div className="flex items-center gap-6">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`font-medium transition-colors ${
                  pathname === link.href
                    ? 'text-[#8B7355] border-b-2 border-[#8B7355]'
                    : 'text-[#A8A39A] hover:text-[#8B7355]'
                }`}
              >
                {link.label}
              </Link>
            ))}

            {/* Wallet Connection */}
            {isConnected ? (
              <div className="flex items-center gap-3">
                <span className="text-sm text-[#5A5652] font-mono">
                  {account?.slice(0, 6)}...{account?.slice(-4)}
                </span>
                <button
                  onClick={disconnect}
                  className="px-4 py-2 text-sm bg-[#E8E3D8] text-[#8B7355] rounded-lg hover:bg-[#D4CFC4] transition-colors"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={handleConnect}
                className="px-4 py-2 text-sm bg-[#8B7355] text-white rounded-lg hover:bg-[#6E5C45] transition-colors"
              >
                Connect Wallet
              </button>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

