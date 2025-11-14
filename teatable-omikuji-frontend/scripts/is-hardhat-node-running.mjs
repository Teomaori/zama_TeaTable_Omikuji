import { ethers } from "ethers";

async function checkIfHardhatNodeIsRunning() {
  const provider = new ethers.JsonRpcProvider("http://localhost:8545");

  try {
    const blockNumber = await provider.getBlockNumber();
    const network = await provider.getNetwork();
    console.log(`✓ Local Hardhat node is running`);
    console.log(`  Chain ID: ${network.chainId}`);
    console.log(`  Block number: ${blockNumber}`);
  } catch (error) {
    console.error("\n");
    console.error("================================================================================\n");
    console.error(" 💥❌ Local Hardhat Node is not running!\n");
    console.error("   To start Hardhat Node:");
    console.error("   ----------------------");
    console.error("   ✅ 1. Open a new terminal window");
    console.error("   ✅ 2. cd to: ../fhevm-hardhat-template");
    console.error("   ✅ 3. Run: npx hardhat node --verbose");
    console.error("   ✅ 4. Wait for the node to start, then re-run this command");
    console.error("\n================================================================================\n");
    console.error("\n");
    process.exit(1);
  }
}

checkIfHardhatNodeIsRunning();


