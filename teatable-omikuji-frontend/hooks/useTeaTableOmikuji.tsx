'use client';

import { ethers } from 'ethers';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FhevmInstance } from '@/lib/fhevm-instance';
import { TeaTableOmikujiABI } from '@/abi/TeaTableOmikujiABI';
import { TeaTableOmikujiAddresses } from '@/abi/TeaTableOmikujiAddresses';
import fortunesData from '@/data/fortunes.json';

interface FortuneResult {
  fortuneNumber: number;
  teaTypeId: number;
  timestamp: number;
  fortuneData: any;
}

interface EncryptedFortune {
  encryptedFortuneNumber: string;
  encryptedTeaTypeId: string;
  timestamp: number;
  index: number;
}

/**
 * Hook for interacting with TeaTableOmikuji contract
 * Based on useFHECounter from reference project
 */
export function useTeaTableOmikuji(parameters: {
  fhevmInstance: FhevmInstance | undefined;
  chainId: number | undefined;
  ethersSigner: ethers.JsonRpcSigner | undefined;
  ethersReadonlyProvider: ethers.ContractRunner | undefined;
  account: string | null;
}) {
  const { fhevmInstance, chainId, ethersSigner, ethersReadonlyProvider, account } = parameters;

  const [isDrawing, setIsDrawing] = useState(false);
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [message, setMessage] = useState('');
  const [fortuneCount, setFortuneCount] = useState<number>(0);
  const [fortunes, setFortunes] = useState<FortuneResult[]>([]);
  const [encryptedFortunes, setEncryptedFortunes] = useState<EncryptedFortune[]>([]);
  const [lastDrawnFortune, setLastDrawnFortune] = useState<FortuneResult | null>(null);
  const [decryptingIndices, setDecryptingIndices] = useState<Set<number>>(new Set());

  const isDrawingRef = useRef(false);
  const isDecryptingRef = useRef(false);

  // Get contract info
  const contractInfo = useMemo(() => {
    if (!chainId) {
      return { abi: TeaTableOmikujiABI.abi, address: undefined };
    }

    const entry = TeaTableOmikujiAddresses[chainId.toString() as keyof typeof TeaTableOmikujiAddresses];
    
    if (!entry || !('address' in entry) || entry.address === ethers.ZeroAddress) {
      return { abi: TeaTableOmikujiABI.abi, address: undefined, chainId };
    }

    return {
      address: entry.address as `0x${string}`,
      chainId: entry.chainId,
      chainName: entry.chainName,
      abi: TeaTableOmikujiABI.abi,
    };
  }, [chainId]);

  const isDeployed = useMemo(() => {
    return Boolean(contractInfo.address && contractInfo.address !== ethers.ZeroAddress);
  }, [contractInfo.address]);

  // Load fortune count
  const loadFortuneCount = useCallback(async () => {
    if (!contractInfo.address || !ethersReadonlyProvider || !account) {
      setFortuneCount(0);
      return;
    }

    try {
      const contract = new ethers.Contract(
        contractInfo.address,
        contractInfo.abi,
        ethersReadonlyProvider
      );

      const count = await contract.getUserFortuneCount(account);
      setFortuneCount(Number(count));
    } catch (error) {
      console.error('Error loading fortune count:', error);
      setFortuneCount(0);
    }
  }, [contractInfo.address, contractInfo.abi, ethersReadonlyProvider, account]);

  useEffect(() => {
    loadFortuneCount();
  }, [loadFortuneCount]);

  // Helper function to create fresh decryption signature using FHEVM's EIP-712 standard
  // Note: Always creates a new signature (no caching) per user request
  const getOrCreateSignature = useCallback(async () => {
    if (!fhevmInstance || !ethersSigner || !contractInfo.address || !account) {
      return null;
    }

    try {
      // Generate fresh keypair using FHEVM instance
      const { publicKey, privateKey } = fhevmInstance.generateKeypair();
      
      const startTimestamp = Math.floor(Date.now() / 1000);
      const durationDays = 365;

      // Create EIP-712 structure using FHEVM instance method
      const eip712 = fhevmInstance.createEIP712(
        publicKey,
        [contractInfo.address],
        startTimestamp,
        durationDays
      );

      // Sign using EIP-712
      const signature = await ethersSigner.signTypedData(
        eip712.domain,
        { UserDecryptRequestVerification: eip712.types.UserDecryptRequestVerification },
        eip712.message
      );

      const signatureData = {
        privateKey,
        publicKey,
        signature,
        startTimestamp,
        durationDays,
        userAddress: account,
        contractAddresses: [contractInfo.address],
        eip712,
      };

      console.log('Created fresh decryption signature (no caching)');
      return signatureData;
    } catch (error) {
      console.error('Error creating signature:', error);
      return null;
    }
  }, [fhevmInstance, ethersSigner, contractInfo.address, account]);

  // Draw fortune
  const drawFortune = useCallback(async (teaTypeId: number) => {
    if (isDrawingRef.current || !fhevmInstance || !ethersSigner || !contractInfo.address) {
      return null;
    }

    isDrawingRef.current = true;
    setIsDrawing(true);
    setMessage('Encrypting tea type...');

    try {
      // Create encrypted input
      const input = fhevmInstance.createEncryptedInput(
        contractInfo.address,
        ethersSigner.address
      );
      input.add8(teaTypeId);

      setMessage('Generating proof...');
      const encrypted = await input.encrypt();

      setMessage('Calling contract...');
      const contract = new ethers.Contract(
        contractInfo.address,
        contractInfo.abi,
        ethersSigner
      );

      const tx = await contract.drawFortune(encrypted.handles[0], encrypted.inputProof);
      
      setMessage(`Waiting for transaction: ${tx.hash.slice(0, 10)}...`);
      const receipt = await tx.wait();

      setMessage('Transaction confirmed! Decrypting result...');

      // Parse event to get request ID
      const event = receipt.logs.find((log: any) => {
        try {
          const parsed = contract.interface.parseLog(log);
          return parsed?.name === 'FortuneDrawn';
        } catch {
          return false;
        }
      });

      if (!event) {
        throw new Error('FortuneDrawn event not found');
      }

      const parsed = contract.interface.parseLog(event);
      const requestId = Number(parsed?.args.requestId);

      // Get the encrypted values
      const [encryptedFortuneNumber, encryptedTeaTypeId, timestamp] = 
        await contract.getUserFortune(account, requestId);

      // Decrypt the values
      setIsDecrypting(true);
      isDecryptingRef.current = true;

      const sig = await getOrCreateSignature();
      if (!sig) {
        throw new Error('Failed to create decryption signature');
      }

      // Decrypt fortune number and tea type
      const decrypted = await fhevmInstance.userDecrypt(
        [
          { handle: encryptedFortuneNumber, contractAddress: contractInfo.address },
          { handle: encryptedTeaTypeId, contractAddress: contractInfo.address },
        ],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        [contractInfo.address],
        account!,
        sig.startTimestamp,
        sig.durationDays
      );

      const fortuneNumber = Number(decrypted[encryptedFortuneNumber]);
      const decryptedTeaTypeId = Number(decrypted[encryptedTeaTypeId]);

      // Find fortune from local data
      const filteredFortunes = fortunesData.fortunes.filter((f) =>
        f.teaTypes.includes(decryptedTeaTypeId)
      );
      const fortuneIndex = fortuneNumber % filteredFortunes.length;
      const fortuneData = filteredFortunes[fortuneIndex];

      const result: FortuneResult = {
        fortuneNumber,
        teaTypeId: decryptedTeaTypeId,
        timestamp: Number(timestamp),
        fortuneData,
      };

      setLastDrawnFortune(result);
      setMessage('Fortune drawn successfully!');

      // Reload count
      await loadFortuneCount();

      return result;
    } catch (error: any) {
      console.error('Error drawing fortune:', error);
      setMessage(`Error: ${error.message || 'Failed to draw fortune'}`);
      throw error;
    } finally {
      isDrawingRef.current = false;
      setIsDrawing(false);
      isDecryptingRef.current = false;
      setIsDecrypting(false);
    }
  }, [fhevmInstance, ethersSigner, contractInfo, account, getOrCreateSignature, loadFortuneCount]);

  // Load encrypted fortune history (without decryption)
  const loadFortuneHistory = useCallback(async () => {
    if (!contractInfo.address || !ethersReadonlyProvider || !account) {
      setEncryptedFortunes([]);
      return;
    }

    try {
      const contract = new ethers.Contract(
        contractInfo.address,
        contractInfo.abi,
        ethersReadonlyProvider
      );

      const count = await contract.getUserFortuneCount(account);
      const countNum = Number(count);
      
      if (countNum === 0) {
        setEncryptedFortunes([]);
        return;
      }

      const encryptedResults: EncryptedFortune[] = [];

      for (let i = 0; i < countNum; i++) {
        const [encryptedFortuneNumber, encryptedTeaTypeId, timestamp] = 
          await contract.getUserFortune(account, i);

        // Skip if handles are invalid
        if (encryptedFortuneNumber === ethers.ZeroHash || encryptedTeaTypeId === ethers.ZeroHash) {
          console.warn(`Skipping fortune ${i}: invalid handles`);
          continue;
        }

        encryptedResults.push({
          encryptedFortuneNumber,
          encryptedTeaTypeId,
          timestamp: Number(timestamp),
          index: i,
        });
      }

      setEncryptedFortunes(encryptedResults);
    } catch (error) {
      console.error('Error loading fortune history:', error);
      setEncryptedFortunes([]);
    }
  }, [contractInfo, ethersReadonlyProvider, account]);

  // Decrypt a single fortune by index
  const decryptSingleFortune = useCallback(async (index: number) => {
    if (!contractInfo.address || !fhevmInstance || !ethersSigner || !account) {
      return null;
    }

    // Check if already decrypting this fortune
    if (decryptingIndices.has(index)) {
      return null;
    }

    // Check if already decrypted
    const existing = fortunes.find((f) => 
      encryptedFortunes[index] && f.timestamp === encryptedFortunes[index].timestamp
    );
    if (existing) {
      return existing;
    }

    const encryptedFortune = encryptedFortunes[index];
    if (!encryptedFortune) {
      return null;
    }

    try {
      setDecryptingIndices(prev => new Set(prev).add(index));

      // Get fresh signature for this decryption
      const sig = await getOrCreateSignature();
      if (!sig) {
        console.warn('Failed to get decryption signature');
        return null;
      }

      // Decrypt
      const decrypted = await fhevmInstance.userDecrypt(
        [
          { handle: encryptedFortune.encryptedFortuneNumber, contractAddress: contractInfo.address },
          { handle: encryptedFortune.encryptedTeaTypeId, contractAddress: contractInfo.address },
        ],
        sig.privateKey,
        sig.publicKey,
        sig.signature,
        [contractInfo.address],
        account,
        sig.startTimestamp,
        sig.durationDays
      );

      const fortuneNumber = Number(decrypted[encryptedFortune.encryptedFortuneNumber]);
      const teaTypeId = Number(decrypted[encryptedFortune.encryptedTeaTypeId]);

      // Find fortune from local data
      const filteredFortunes = fortunesData.fortunes.filter((f) =>
        f.teaTypes.includes(teaTypeId)
      );
      const fortuneIndex = fortuneNumber % filteredFortunes.length;
      const fortuneData = filteredFortunes[fortuneIndex];

      const decryptedFortune: FortuneResult = {
        fortuneNumber,
        teaTypeId,
        timestamp: encryptedFortune.timestamp,
        fortuneData,
      };

      // Add to fortunes array
      setFortunes(prev => {
        const updated = [...prev];
        // Replace or add at the correct position
        const existingIdx = updated.findIndex(f => f.timestamp === encryptedFortune.timestamp);
        if (existingIdx >= 0) {
          updated[existingIdx] = decryptedFortune;
        } else {
          updated.push(decryptedFortune);
        }
        return updated;
      });

      return decryptedFortune;
    } catch (error) {
      console.error('Error decrypting fortune:', error);
      return null;
    } finally {
      setDecryptingIndices(prev => {
        const updated = new Set(prev);
        updated.delete(index);
        return updated;
      });
    }
  }, [contractInfo, fhevmInstance, ethersSigner, account, encryptedFortunes, fortunes, decryptingIndices, getOrCreateSignature]);

  useEffect(() => {
    if (fortuneCount > 0) {
      loadFortuneHistory();
    }
  }, [fortuneCount, loadFortuneHistory]);

  // Reset draw state to allow drawing again
  const resetDraw = useCallback(() => {
    setLastDrawnFortune(null);
    setMessage('');
  }, []);

  return {
    contractAddress: contractInfo.address,
    isDeployed,
    isDrawing,
    isDecrypting,
    message,
    fortuneCount,
    fortunes,
    encryptedFortunes,
    decryptingIndices,
    lastDrawnFortune,
    drawFortune,
    loadFortuneHistory,
    decryptSingleFortune,
    resetDraw,
    canDraw: Boolean(fhevmInstance && ethersSigner && contractInfo.address && !isDrawing),
  };
}


