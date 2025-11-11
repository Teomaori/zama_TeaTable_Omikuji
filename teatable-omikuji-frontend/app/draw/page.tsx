'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useWallet } from '@/hooks/useWallet';
import { useFhevm } from '@/hooks/useFhevm';
import { useTeaTableOmikuji } from '@/hooks/useTeaTableOmikuji';
import fortunesData from '@/data/fortunes.json';

export default function DrawPage() {
  const { account, isConnected, provider, chainId } = useWallet();
  const { fhevm, isReady: fhevmReady } = useFhevm(provider, chainId);
  
  // Get signer
  const [signer, setSigner] = useState<any>(null);
  
  useEffect(() => {
    if (provider && account) {
      provider.getSigner(account).then(setSigner).catch(console.error);
    } else {
      setSigner(null);
    }
  }, [provider, account]);

  const {
    drawFortune,
    isDrawing,
    message,
    lastDrawnFortune,
    canDraw,
    isDeployed,
    resetDraw,
  } = useTeaTableOmikuji({
    fhevmInstance: fhevm ?? undefined,
    chainId: chainId ?? undefined,
    ethersSigner: signer,
    ethersReadonlyProvider: provider ?? undefined,
    account,
  });

  const [selectedTeaType, setSelectedTeaType] = useState<number | null>(null);

  const handleDraw = async () => {
    if (!selectedTeaType || !canDraw) return;

    try {
      await drawFortune(selectedTeaType);
    } catch (error) {
      console.error('Error drawing fortune:', error);
    }
  };

  if (!isConnected) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-serif text-[#8B7355]">Please Connect Your Wallet</h2>
          <p className="text-[#A8A39A]">
            Connect your wallet using the button in the navigation bar to start drawing fortunes.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen p-6 bg-gradient-to-b from-[#F5F1E8] to-[#E8DDD0]">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-serif font-bold text-[#8B7355]">
            Draw Your Fortune
          </h1>
          <p className="text-[#A8A39A] mt-2">
            Select your tea type and discover your fortune
          </p>
        </div>

        {/* Show deployment status */}
        {!isDeployed && isConnected && (
          <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-yellow-800">Contract not deployed on this network. Please deploy first.</p>
          </div>
        )}

        {/* Show readiness status for debugging */}
        {isConnected && (
          <div className="mb-4 p-3 bg-gray-50 border border-gray-200 rounded-lg text-xs">
            <p className="font-mono">
              Status: 
              FHEVM {fhevmReady ? '✓' : '✗'} | 
              Signer {signer ? '✓' : '✗'} | 
              Contract {isDeployed ? '✓' : '✗'} | 
              CanDraw {canDraw ? '✓' : '✗'}
            </p>
          </div>
        )}

        {/* Show status message */}
        {message && (
          <div className="mb-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-blue-800">{message}</p>
          </div>
        )}

        {!lastDrawnFortune ? (
          <>
            {/* Tea Type Selection */}
            <div className="mb-8">
              <h2 className="text-2xl font-serif text-[#6E5C45] mb-4">
                Select Your Tea
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {fortunesData.teaTypes.map((tea) => (
                  <button
                    key={tea.id}
                    onClick={() => setSelectedTeaType(tea.id)}
                    className={`p-6 rounded-lg border-2 transition-all ${
                      selectedTeaType === tea.id
                        ? 'border-[#8B7355] bg-white shadow-lg'
                        : 'border-[#E8E3D8] bg-white/50 hover:border-[#D4CFC4]'
                    }`}
                  >
                    <div className="text-4xl mb-2">🍵</div>
                    <h3 className="font-serif font-semibold text-[#8B7355]">
                      {tea.name}
                    </h3>
                    <p className="text-sm text-[#A8A39A]">{tea.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Draw Button */}
            <div className="text-center">
              <button
                onClick={handleDraw}
                disabled={!selectedTeaType || isDrawing || !canDraw}
                className="bg-[#8B7355] hover:bg-[#6E5C45] disabled:bg-[#D4CFC4] text-white font-semibold px-12 py-4 rounded-lg text-lg transition-colors shadow-md"
              >
                {isDrawing ? 'Drawing...' : 'Draw Your Fortune'}
              </button>
            </div>
          </>
        ) : (
          /* Fortune Display */
          <div className="max-w-2xl mx-auto bg-white rounded-xl p-8 shadow-lg space-y-6">
            <h2 className="text-3xl font-serif font-bold text-[#8B7355] text-center">
              {lastDrawnFortune.fortuneData.title}
            </h2>

            <div className="text-center text-sm text-[#A8A39A] mb-4">
              Fortune #{lastDrawnFortune.fortuneNumber} • {new Date(lastDrawnFortune.timestamp * 1000).toLocaleString()}
            </div>

            <div className="space-y-4 text-[#5A5652]">
              <div>
                <span className="font-semibold text-[#8B7355]">Water Temperature:</span> {lastDrawnFortune.fortuneData.waterTemp}
              </div>
              <div>
                <span className="font-semibold text-[#8B7355]">Rhythm:</span> {lastDrawnFortune.fortuneData.rhythm}
              </div>
              <div>
                <span className="font-semibold text-[#8B7355]">Atmosphere:</span> {lastDrawnFortune.fortuneData.atmosphere}
              </div>
              <div className="pt-4 border-t border-[#E8E3D8]">
                <span className="font-semibold text-[#C8553D]">Blessing:</span>{' '}
                <span className="italic">{lastDrawnFortune.fortuneData.blessing}</span>
              </div>
            </div>

            <div className="flex gap-4 justify-center pt-4">
              <button
                onClick={() => {
                  setSelectedTeaType(null);
                  resetDraw();
                }}
                className="px-6 py-2 border-2 border-[#8B7355] text-[#8B7355] rounded-lg hover:bg-[#8B7355] hover:text-white transition-colors"
              >
                Draw Again
              </button>
              <Link
                href="/history"
                className="inline-block px-6 py-2 bg-[#7C9885] text-white rounded-lg hover:bg-[#637A6A] transition-colors text-center"
              >
                View History
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

