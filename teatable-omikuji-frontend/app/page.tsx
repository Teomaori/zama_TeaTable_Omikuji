'use client';

import Link from 'next/link';
import { useWallet } from '@/hooks/useWallet';

export default function HomePage() {
  const { isConnected } = useWallet();

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-gradient-to-b from-[#F5F1E8] to-[#E8DDD0]">
      <div className="max-w-2xl w-full text-center space-y-8">
        {/* Title */}
        <h1 className="font-serif text-5xl md:text-6xl font-bold text-[#8B7355] mb-4">
          TeaTable Omikuji
        </h1>
        
        {/* Slogan */}
        <p className="text-xl text-[#6E5C45] font-serif italic">
          One fortune, one seat - The tea ceremony has spirit
        </p>

        {/* Description */}
        <div className="bg-white/80 backdrop-blur rounded-xl p-8 shadow-lg space-y-4">
          <p className="text-[#5A5652]">
            Draw your tea fortune before the ceremony begins. Encrypted on-chain with FHEVM technology,
            your fortune guides water temperature, rhythm, and atmosphere - bringing ritual meaning to each cup.
          </p>
          
          <div className="flex items-center justify-center gap-4 text-sm text-[#7C9885]">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🍵</span>
              <span>Draw Fortune</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl">🔒</span>
              <span>Encrypted Privacy</span>
            </div>
            <span>•</span>
            <div className="flex items-center gap-2">
              <span className="text-2xl">📜</span>
              <span>View History</span>
            </div>
          </div>
        </div>

        {/* CTA Button */}
        <div className="space-y-4">
          {isConnected ? (
            <Link
              href="/draw"
              className="inline-block bg-[#7C9885] hover:bg-[#637A6A] text-white font-semibold px-12 py-4 rounded-lg text-lg transition-colors shadow-md hover:shadow-lg"
            >
              Enter Tea Table
            </Link>
          ) : (
            <div className="space-y-3">
              <p className="text-[#A8A39A]">
                Connect your wallet using the button in the navigation bar to begin
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="absolute bottom-6 text-center text-sm text-[#A8A39A]">
        <p>Powered by FHEVM • Privacy-preserving blockchain technology</p>
      </footer>
    </main>
  );
}
