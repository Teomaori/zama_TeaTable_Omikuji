import { execSync } from "child_process";
import * as fs from "fs";
import * as path from "path";

const CONTRACT_NAME = "TeaTableOmikuji";

// Path to fhevm-hardhat-template (one level up from frontend)
const rel = "../fhevm-hardhat-template";

// Output directory for ABI files
const outdir = path.resolve("./abi");

if (!fs.existsSync(outdir)) {
  fs.mkdirSync(outdir);
}

const dir = path.resolve(rel);
const dirname = path.basename(dir);

const line =
  "\n===================================================================\n";

if (!fs.existsSync(dir)) {
  console.error(
    `${line}Unable to locate ${rel}. Expecting ${dirname} at the same level as this frontend${line}`
  );
  process.exit(1);
}

if (!fs.existsSync(outdir)) {
  console.error(`${line}Unable to locate ${outdir}.${line}`);
  process.exit(1);
}

const deploymentsDir = path.join(dir, "deployments");

function deployOnHardhatNode() {
  if (process.platform === "win32") {
    // Not supported on Windows
    console.warn("Auto-deployment on Hardhat node is not supported on Windows.");
    return;
  }
  try {
    console.log("Attempting to deploy on local Hardhat node...");
    execSync(`cd ${dir} && npx hardhat node > /dev/null 2>&1 & sleep 2 && npx hardhat deploy --network localhost`, {
      stdio: "inherit",
      shell: true,
    });
  } catch (e) {
    console.warn(`Auto-deployment failed: ${e.message}`);
  }
}

function readDeployment(chainName, chainId, contractName, optional) {
  const chainDeploymentDir = path.join(deploymentsDir, chainName);

  if (!fs.existsSync(chainDeploymentDir) && chainId === 31337) {
    // Try to auto-deploy the contract on hardhat node!
    deployOnHardhatNode();
  }

  if (!fs.existsSync(chainDeploymentDir)) {
    console.error(
      `${line}Unable to locate '${chainDeploymentDir}' directory.\n\n1. Go to '${dirname}' directory\n2. Run 'npx hardhat deploy --network ${chainName}'.${line}`
    );
    if (!optional) {
      process.exit(1);
    }
    return undefined;
  }

  const contractPath = path.join(chainDeploymentDir, `${contractName}.json`);
  
  if (!fs.existsSync(contractPath)) {
    console.error(
      `${line}Contract deployment file not found: ${contractPath}\n\nPlease deploy ${contractName} on ${chainName} network.${line}`
    );
    if (!optional) {
      process.exit(1);
    }
    return undefined;
  }

  const jsonString = fs.readFileSync(contractPath, "utf-8");
  const obj = JSON.parse(jsonString);
  obj.chainId = chainId;

  return obj;
}

// Auto deployed on Linux/Mac (will fail on windows)
const deployLocalhost = readDeployment("localhost", 31337, CONTRACT_NAME, false /* optional */);

// Sepolia is optional
let deploySepolia = readDeployment("sepolia", 11155111, CONTRACT_NAME, true /* optional */);
if (!deploySepolia) {
  deploySepolia = { 
    abi: deployLocalhost.abi, 
    address: "0x0000000000000000000000000000000000000000",
    chainId: 11155111
  };
  console.warn(`${line}Sepolia deployment not found. Using placeholder address.${line}`);
}

if (deployLocalhost && deploySepolia) {
  if (
    JSON.stringify(deployLocalhost.abi) !== JSON.stringify(deploySepolia.abi)
  ) {
    console.error(
      `${line}Deployments on localhost and Sepolia differ. Can't use the same ABI on both networks. Consider re-deploying the contracts on both networks.${line}`
    );
    process.exit(1);
  }
}

const tsCode = `/*
 * This file is auto-generated.
 * Command: 'npm run genabi'
 */
export const ${CONTRACT_NAME}ABI = ${JSON.stringify({ abi: deployLocalhost.abi }, null, 2)} as const;
`;

const tsAddresses = `/*
 * This file is auto-generated.
 * Command: 'npm run genabi'
 */
export const ${CONTRACT_NAME}Addresses = {
  "11155111": { 
    address: "${deploySepolia.address}", 
    chainId: 11155111, 
    chainName: "sepolia" 
  },
  "31337": { 
    address: "${deployLocalhost.address}", 
    chainId: 31337, 
    chainName: "hardhat" 
  },
} as const;

export type ChainId = keyof typeof ${CONTRACT_NAME}Addresses;
`;

console.log(`✓ Generated ${path.join(outdir, `${CONTRACT_NAME}ABI.ts`)}`);
console.log(`✓ Generated ${path.join(outdir, `${CONTRACT_NAME}Addresses.ts`)}`);
console.log(`\nAddresses:`);
console.log(`  Localhost: ${deployLocalhost.address}`);
console.log(`  Sepolia:   ${deploySepolia.address}`);

fs.writeFileSync(path.join(outdir, `${CONTRACT_NAME}ABI.ts`), tsCode, "utf-8");
fs.writeFileSync(
  path.join(outdir, `${CONTRACT_NAME}Addresses.ts`),
  tsAddresses,
  "utf-8"
);


