'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useWallet } from '@/hooks/useWallet';
import { useFhevm } from '@/hooks/useFhevm';
import { useTeaTableOmikuji } from '@/hooks/useTeaTableOmikuji';
import fortunesData from '@/data/fortunes.json';

export default function HistoryPage() {
  const { account, isConnected, provider, chainId } = useWallet();
  const { fhevm } = useFhevm(provider, chainId);
  
  const [signer, setSigner] = useState<any>(null);
  
  useEffect(() => {
    if (provider && account) {
      provider.getSigner(account).then(setSigner).catch(console.error);
    } else {
      setSigner(null);
    }
  }, [provider, account]);

  const { 
    encryptedFortunes, 
    fortunes,
    fortuneCount, 
    decryptSingleFortune,
    decryptingIndices,
  } = useTeaTableOmikuji({
    fhevmInstance: fhevm ?? undefined,
    chainId: chainId ?? undefined,
    ethersSigner: signer,
    ethersReadonlyProvider: provider ?? undefined,
    account,
  });

  const [selectedTeaType, setSelectedTeaType] = useState<number | null>(null);

  // Handle decrypt button click
  const handleDecrypt = async (index: number) => {
    await decryptSingleFortune(index);
  };

  // Get decrypted fortune by timestamp
  const getDecryptedFortune = (timestamp: number) => {
    return fortunes.find(f => f.timestamp === timestamp);
  };

  // Filter encrypted fortunes by tea type (only show decrypted fortunes that match)
  const filteredEncryptedFortunes = selectedTeaType !== null
    ? encryptedFortunes.filter((ef) => {
        const decrypted = getDecryptedFortune(ef.timestamp);
        // Only show if decrypted and tea type matches
        return decrypted && decrypted.teaTypeId === selectedTeaType;
      })
    : encryptedFortunes;

  if (!isConnected) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-serif text-[#8B7355]">Please Connect Your Wallet</h2>
          <p className="text-[#A8A39A]">
            Connect your wallet using the button in the navigation bar to view your fortune history.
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
            Fortune History ({fortuneCount})
          </h1>
          <p className="text-[#A8A39A] mt-2">
            Review your past tea fortunes and their guidance
          </p>
        </div>

        {fortuneCount === 0 ? (
          /* Empty State */
          <div className="max-w-2xl mx-auto bg-white rounded-xl p-12 shadow-lg text-center space-y-6">
            <div className="text-6xl">🍵</div>
            <h2 className="text-2xl font-serif text-[#8B7355]">
              No fortunes yet
            </h2>
            <p className="text-[#A8A39A]">
              Start your tea journey by drawing your first fortune
            </p>
            <Link
              href="/draw"
              className="inline-block bg-[#8B7355] hover:bg-[#6E5C45] text-white font-semibold px-8 py-3 rounded-lg transition-colors"
            >
              Draw Your First Fortune
            </Link>
          </div>
        ) : (
          <>
            {/* Tea Type Filter */}
            <div className="mb-6">
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedTeaType(null)}
                  className={`px-4 py-2 rounded-lg transition-colors ${
                    selectedTeaType === null
                      ? 'bg-[#8B7355] text-white'
                      : 'bg-white text-[#8B7355] border border-[#E8E3D8]'
                  }`}
                >
                  All Tea Types
                </button>
                {fortunesData.teaTypes.map((tea) => (
                  <button
                    key={tea.id}
                    onClick={() => setSelectedTeaType(tea.id)}
                    className={`px-4 py-2 rounded-lg transition-colors ${
                      selectedTeaType === tea.id
                        ? 'bg-[#8B7355] text-white'
                        : 'bg-white text-[#8B7355] border border-[#E8E3D8]'
                    }`}
                  >
                    {tea.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Fortune List */}
            <div className="grid gap-4">
              {filteredEncryptedFortunes.map((encryptedFortune) => {
                const decryptedFortune = getDecryptedFortune(encryptedFortune.timestamp);
                const isDecrypted = !!decryptedFortune;
                const isDecrypting = decryptingIndices.has(encryptedFortune.index);
                const teaType = decryptedFortune 
                  ? fortunesData.teaTypes.find((t) => t.id === decryptedFortune.teaTypeId)
                  : null;

                return (
                  <div
                    key={encryptedFortune.index}
                    className="bg-white rounded-lg p-6 shadow-md hover:shadow-lg transition-shadow"
                  >
                    {isDecrypted ? (
                      /* Decrypted View */
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-2xl">🍵</span>
                            <h3 className="text-xl font-serif font-semibold text-[#8B7355]">
                              {decryptedFortune.fortuneData.title}
                            </h3>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-[#A8A39A] mb-3">
                            <span>Fortune #{decryptedFortune.fortuneNumber}</span>
                            <span>•</span>
                            <span className="px-2 py-1 bg-[#7C9885] text-white rounded text-xs">
                              {teaType?.name}
                            </span>
                            <span>•</span>
                            <span>{new Date(decryptedFortune.timestamp * 1000).toLocaleString()}</span>
                          </div>
                          <p className="text-[#5A5652] italic mb-4">
                            &quot;{decryptedFortune.fortuneData.blessing}&quot;
                          </p>
                          
                          {/* Details Section */}
                          <div className="mt-4 pt-4 border-t border-[#E8E3D8] space-y-3 text-[#5A5652]">
                            <div>
                              <span className="font-semibold text-[#8B7355]">Water Temperature:</span>{' '}
                              {decryptedFortune.fortuneData.waterTemp}
                            </div>
                            <div>
                              <span className="font-semibold text-[#8B7355]">Rhythm:</span>{' '}
                              {decryptedFortune.fortuneData.rhythm}
                            </div>
                            <div>
                              <span className="font-semibold text-[#8B7355]">Atmosphere:</span>{' '}
                              {decryptedFortune.fortuneData.atmosphere}
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Encrypted View */
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className="text-2xl">🔒</span>
                            <h3 className="text-xl font-serif font-semibold text-[#A8A39A]">
                              Encrypted Fortune
                            </h3>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-[#A8A39A] mb-3">
                            <span>{new Date(encryptedFortune.timestamp * 1000).toLocaleString()}</span>
                          </div>
                          <p className="text-[#A8A39A] italic mb-4">
                            Click decrypt to view your fortune details
                          </p>
                          
                          <button
                            onClick={() => handleDecrypt(encryptedFortune.index)}
                            disabled={isDecrypting}
                            className="px-4 py-2 bg-[#8B7355] hover:bg-[#6E5C45] disabled:bg-[#D4CFC4] text-white rounded-lg transition-colors text-sm font-medium"
                          >
                            {isDecrypting ? 'Decrypting...' : '🔓 Decrypt Fortune'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {filteredEncryptedFortunes.length === 0 && selectedTeaType !== null && (
              <div className="text-center py-12">
                <p className="text-[#A8A39A]">
                  No fortunes found for this tea type
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

