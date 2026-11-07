import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import "dotenv/config.js";

const DEFAULT_EDUCHAIN_CONTRACT = "0xF0B44eE47444866Df26997E777A40A45aB8C8BB9";
const rpcUrl = process.env.SEPOLIA_RPC_URL;
let privateKey = process.env.PRIVATE_KEY;
const contractAddress = process.env.EDUCHAIN_CONTRACT || DEFAULT_EDUCHAIN_CONTRACT;

let provider = null;
let wallet = null;
let contract = null;
let configError = null;

if (!rpcUrl) {
  configError = "Missing SEPOLIA_RPC_URL in backend/.env";
} else if (!privateKey) {
  configError = "Missing PRIVATE_KEY in backend/.env";
} else {
  if (!privateKey.startsWith("0x")) {
    privateKey = `0x${privateKey}`;
  }
  const pkRegex = /^0x[0-9a-fA-F]{64}$/;
  if (!pkRegex.test(privateKey)) {
    configError = `PRIVATE_KEY must be 0x + 64 hex chars. Got length=${privateKey.length}`;
  } else {
    provider = new ethers.JsonRpcProvider(rpcUrl);
    wallet = new ethers.Wallet(privateKey, provider);
    const abiPath = path.join(process.cwd(), "src", "lib", "educhain.abi.json");
    const abi = JSON.parse(fs.readFileSync(abiPath, "utf8"));
    contract = new ethers.Contract(contractAddress, abi, wallet);
  }
}

if (configError) {
  console.warn(`[EduChain] ${configError} (on-chain write disabled until configured)`);
}

export { contract, provider, wallet, contractAddress, configError };
