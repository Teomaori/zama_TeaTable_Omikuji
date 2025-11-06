import { task } from "hardhat/config";
import type { TaskArguments } from "hardhat/types";

task("task:drawFortune")
  .addParam("teaTypeId", "The tea type ID (1-6)")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;
    const TeaTableOmikuji = await deployments.get("TeaTableOmikuji");
    const teaTableOmikujiAddress = TeaTableOmikuji.address;
    const teaTableOmikuji = await ethers.getContractAt("TeaTableOmikuji", teaTableOmikujiAddress);

    const teaTypeId = parseInt(taskArguments.teaTypeId);
    if (teaTypeId < 1 || teaTypeId > 6) {
      throw new Error("Tea type ID must be between 1 and 6");
    }

    console.log(`Drawing fortune with tea type ${teaTypeId}...`);
    console.log(`TeaTableOmikuji contract: ${teaTableOmikujiAddress}`);

    // Note: This task is for demonstration purposes
    // In production, use the frontend to properly encrypt the tea type ID
    console.log("⚠️  This task requires FHEVM encryption setup. Use the frontend to draw fortunes.");
  });

task("task:getUserFortuneCount")
  .addParam("userAddress", "The user address to query")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;
    const TeaTableOmikuji = await deployments.get("TeaTableOmikuji");
    const teaTableOmikujiAddress = TeaTableOmikuji.address;
    const teaTableOmikuji = await ethers.getContractAt("TeaTableOmikuji", teaTableOmikujiAddress);

    const userAddress = taskArguments.userAddress;
    const count = await teaTableOmikuji.getUserFortuneCount(userAddress);

    console.log(`User ${userAddress} has drawn ${count} fortune(s)`);
  });

task("task:getTotalFortunesDrawn").setAction(async function (taskArguments: TaskArguments, hre) {
  const { ethers, deployments } = hre;
  const TeaTableOmikuji = await deployments.get("TeaTableOmikuji");
  const teaTableOmikujiAddress = TeaTableOmikuji.address;
  const teaTableOmikuji = await ethers.getContractAt("TeaTableOmikuji", teaTableOmikujiAddress);

  const total = await teaTableOmikuji.totalFortunesDrawn();

  console.log(`Total fortunes drawn: ${total}`);
});

task("task:getUserFortuneTimestamps")
  .addParam("userAddress", "The user address to query")
  .setAction(async function (taskArguments: TaskArguments, hre) {
    const { ethers, deployments } = hre;
    const TeaTableOmikuji = await deployments.get("TeaTableOmikuji");
    const teaTableOmikujiAddress = TeaTableOmikuji.address;
    const teaTableOmikuji = await ethers.getContractAt("TeaTableOmikuji", teaTableOmikujiAddress);

    const userAddress = taskArguments.userAddress;
    const timestamps = await teaTableOmikuji.getUserFortuneTimestamps(userAddress);

    console.log(`User ${userAddress} fortune timestamps:`);
    timestamps.forEach((timestamp, index) => {
      const date = new Date(Number(timestamp) * 1000);
      console.log(`  ${index}: ${date.toISOString()} (${timestamp})`);
    });
  });


