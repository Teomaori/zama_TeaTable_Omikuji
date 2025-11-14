import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";
import { ethers, fhevm } from "hardhat";
import { TeaTableOmikuji, TeaTableOmikuji__factory } from "../types";
import { expect } from "chai";
import { FhevmType } from "@fhevm/hardhat-plugin";

type Signers = {
  deployer: HardhatEthersSigner;
  alice: HardhatEthersSigner;
  bob: HardhatEthersSigner;
};

async function deployFixture() {
  const factory = (await ethers.getContractFactory("TeaTableOmikuji")) as TeaTableOmikuji__factory;
  const teaTableOmikujiContract = (await factory.deploy()) as TeaTableOmikuji;
  const teaTableOmikujiContractAddress = await teaTableOmikujiContract.getAddress();

  return { teaTableOmikujiContract, teaTableOmikujiContractAddress };
}

describe("TeaTableOmikuji", function () {
  let signers: Signers;
  let teaTableOmikujiContract: TeaTableOmikuji;
  let teaTableOmikujiContractAddress: string;

  before(async function () {
    const ethSigners: HardhatEthersSigner[] = await ethers.getSigners();
    signers = { deployer: ethSigners[0], alice: ethSigners[1], bob: ethSigners[2] };
  });

  beforeEach(async function () {
    // Check whether the tests are running against an FHEVM mock environment
    if (!fhevm.isMock) {
      console.warn(`This hardhat test suite cannot run on Sepolia Testnet`);
      this.skip();
    }

    ({ teaTableOmikujiContract, teaTableOmikujiContractAddress } = await deployFixture());
  });

  it("should initialize with zero fortunes drawn", async function () {
    const totalFortunesDrawn = await teaTableOmikujiContract.totalFortunesDrawn();
    expect(totalFortunesDrawn).to.eq(0n);

    const aliceFortuneCount = await teaTableOmikujiContract.getUserFortuneCount(signers.alice.address);
    expect(aliceFortuneCount).to.eq(0n);
  });

  it("should draw a fortune with encrypted tea type", async function () {
    // Encrypt tea type ID = 1 (Green Tea)
    const teaTypeId = 1;
    const encryptedInput = await fhevm
      .createEncryptedInput(teaTableOmikujiContractAddress, signers.alice.address)
      .add8(teaTypeId)
      .encrypt();

    // Draw fortune
    const tx = await teaTableOmikujiContract
      .connect(signers.alice)
      .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);
    
    const receipt = await tx.wait();

    // Check event emission
    expect(receipt?.logs).to.have.lengthOf.greaterThan(0);

    // Check fortune count increased
    const aliceFortuneCount = await teaTableOmikujiContract.getUserFortuneCount(signers.alice.address);
    expect(aliceFortuneCount).to.eq(1n);

    const totalFortunesDrawn = await teaTableOmikujiContract.totalFortunesDrawn();
    expect(totalFortunesDrawn).to.eq(1n);
  });

  it("should decrypt drawn fortune correctly", async function () {
    // Encrypt tea type ID = 2 (White Tea)
    const teaTypeId = 2;
    const encryptedInput = await fhevm
      .createEncryptedInput(teaTableOmikujiContractAddress, signers.alice.address)
      .add8(teaTypeId)
      .encrypt();

    // Draw fortune
    const tx = await teaTableOmikujiContract
      .connect(signers.alice)
      .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);
    await tx.wait();

    // Get fortune
    const [encryptedFortuneNumber, encryptedTeaTypeId, timestamp] = 
      await teaTableOmikujiContract.getUserFortune(signers.alice.address, 0);

    // Decrypt fortune number
    const decryptedFortuneNumber = await fhevm.userDecryptEuint(
      FhevmType.euint16,
      encryptedFortuneNumber,
      teaTableOmikujiContractAddress,
      signers.alice,
    );

    // Decrypt tea type ID
    const decryptedTeaTypeId = await fhevm.userDecryptEuint(
      FhevmType.euint8,
      encryptedTeaTypeId,
      teaTableOmikujiContractAddress,
      signers.alice,
    );

    // Verify fortune number is in valid range (0-99)
    expect(decryptedFortuneNumber).to.be.gte(0);
    expect(decryptedFortuneNumber).to.be.lte(99);

    // Verify tea type ID matches
    expect(decryptedTeaTypeId).to.eq(teaTypeId);

    // Verify timestamp is recent
    expect(timestamp).to.be.greaterThan(0);
  });

  it("should allow multiple fortunes per user", async function () {
    // Draw first fortune (Green Tea)
    let encryptedInput = await fhevm
      .createEncryptedInput(teaTableOmikujiContractAddress, signers.alice.address)
      .add8(1)
      .encrypt();
    await teaTableOmikujiContract
      .connect(signers.alice)
      .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);

    // Draw second fortune (Oolong Tea)
    encryptedInput = await fhevm
      .createEncryptedInput(teaTableOmikujiContractAddress, signers.alice.address)
      .add8(4)
      .encrypt();
    await teaTableOmikujiContract
      .connect(signers.alice)
      .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);

    // Draw third fortune (Black Tea)
    encryptedInput = await fhevm
      .createEncryptedInput(teaTableOmikujiContractAddress, signers.alice.address)
      .add8(5)
      .encrypt();
    await teaTableOmikujiContract
      .connect(signers.alice)
      .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);

    // Check fortune count
    const aliceFortuneCount = await teaTableOmikujiContract.getUserFortuneCount(signers.alice.address);
    expect(aliceFortuneCount).to.eq(3n);

    // Get all timestamps
    const timestamps = await teaTableOmikujiContract.getUserFortuneTimestamps(signers.alice.address);
    expect(timestamps).to.have.lengthOf(3);
    
    // Verify timestamps are in ascending order
    expect(timestamps[1]).to.be.gte(timestamps[0]);
    expect(timestamps[2]).to.be.gte(timestamps[1]);
  });

  it("should maintain separate fortune lists for different users", async function () {
    // Alice draws a fortune (Green Tea)
    let encryptedInput = await fhevm
      .createEncryptedInput(teaTableOmikujiContractAddress, signers.alice.address)
      .add8(1)
      .encrypt();
    await teaTableOmikujiContract
      .connect(signers.alice)
      .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);

    // Bob draws a fortune (Black Tea)
    encryptedInput = await fhevm
      .createEncryptedInput(teaTableOmikujiContractAddress, signers.bob.address)
      .add8(5)
      .encrypt();
    await teaTableOmikujiContract
      .connect(signers.bob)
      .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);

    // Verify counts
    const aliceFortuneCount = await teaTableOmikujiContract.getUserFortuneCount(signers.alice.address);
    const bobFortuneCount = await teaTableOmikujiContract.getUserFortuneCount(signers.bob.address);
    
    expect(aliceFortuneCount).to.eq(1n);
    expect(bobFortuneCount).to.eq(1n);

    const totalFortunesDrawn = await teaTableOmikujiContract.totalFortunesDrawn();
    expect(totalFortunesDrawn).to.eq(2n);

    // Decrypt Alice's fortune
    const [aliceFortuneNumber, aliceTeaTypeId] = 
      await teaTableOmikujiContract.getUserFortune(signers.alice.address, 0);
    const aliceDecryptedTeaTypeId = await fhevm.userDecryptEuint(
      FhevmType.euint8,
      aliceTeaTypeId,
      teaTableOmikujiContractAddress,
      signers.alice,
    );
    expect(aliceDecryptedTeaTypeId).to.eq(1);

    // Decrypt Bob's fortune
    const [bobFortuneNumber, bobTeaTypeId] = 
      await teaTableOmikujiContract.getUserFortune(signers.bob.address, 0);
    const bobDecryptedTeaTypeId = await fhevm.userDecryptEuint(
      FhevmType.euint8,
      bobTeaTypeId,
      teaTableOmikujiContractAddress,
      signers.bob,
    );
    expect(bobDecryptedTeaTypeId).to.eq(5);
  });

  it("should revert when accessing out of bounds fortune index", async function () {
    await expect(
      teaTableOmikujiContract.getUserFortune(signers.alice.address, 0)
    ).to.be.revertedWith("Fortune index out of bounds");

    // Draw one fortune
    const encryptedInput = await fhevm
      .createEncryptedInput(teaTableOmikujiContractAddress, signers.alice.address)
      .add8(1)
      .encrypt();
    await teaTableOmikujiContract
      .connect(signers.alice)
      .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);

    // Try to access index 1 (out of bounds)
    await expect(
      teaTableOmikujiContract.getUserFortune(signers.alice.address, 1)
    ).to.be.revertedWith("Fortune index out of bounds");
  });

  it("should allow reauthorization of fortune", async function () {
    // Draw a fortune
    const encryptedInput = await fhevm
      .createEncryptedInput(teaTableOmikujiContractAddress, signers.alice.address)
      .add8(3)
      .encrypt();
    await teaTableOmikujiContract
      .connect(signers.alice)
      .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);

    // Reauthorize (should not revert)
    const tx = await teaTableOmikujiContract.connect(signers.alice).reauthorizeFortune(0);
    await tx.wait();

    // Verify can still decrypt
    const [encryptedFortuneNumber, encryptedTeaTypeId] = 
      await teaTableOmikujiContract.getUserFortune(signers.alice.address, 0);
    
    const decryptedTeaTypeId = await fhevm.userDecryptEuint(
      FhevmType.euint8,
      encryptedTeaTypeId,
      teaTableOmikujiContractAddress,
      signers.alice,
    );
    
    expect(decryptedTeaTypeId).to.eq(3);
  });

  it("should generate different random fortune numbers", async function () {
    const numDraws = 5;
    const fortuneNumbers: number[] = [];

    for (let i = 0; i < numDraws; i++) {
      const encryptedInput = await fhevm
        .createEncryptedInput(teaTableOmikujiContractAddress, signers.alice.address)
        .add8(1) // Same tea type
        .encrypt();
      
      await teaTableOmikujiContract
        .connect(signers.alice)
        .drawFortune(encryptedInput.handles[0], encryptedInput.inputProof);

      const [encryptedFortuneNumber] = 
        await teaTableOmikujiContract.getUserFortune(signers.alice.address, i);
      
      const decryptedFortuneNumber = await fhevm.userDecryptEuint(
        FhevmType.euint16,
        encryptedFortuneNumber,
        teaTableOmikujiContractAddress,
        signers.alice,
      );

      fortuneNumbers.push(Number(decryptedFortuneNumber));
    }

    // Check that not all fortune numbers are identical
    // (with high probability, at least 2 should be different out of 5 draws)
    const uniqueNumbers = new Set(fortuneNumbers);
    expect(uniqueNumbers.size).to.be.greaterThan(1);

    // All numbers should be in valid range
    fortuneNumbers.forEach(num => {
      expect(num).to.be.gte(0);
      expect(num).to.be.lte(99);
    });
  });
});


