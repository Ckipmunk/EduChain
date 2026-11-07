import { ethers } from "ethers";
import fs from "fs";
import path from "path";
import "dotenv/config.js";

const DEFAULT_NFT_CONTRACT = "0x35104ca0B85E09DACc6344C6efcEbc38d0d0581F";
const rpcUrl = process.env.SEPOLIA_RPC_URL;
let privateKey = process.env.PRIVATE_KEY;
const nftAddress = process.env.EDU_NFT_CONTRACT || DEFAULT_NFT_CONTRACT;

let provider = null;
let wallet = null;
let nftContract = null;
let nftConfigError = null;

if (!rpcUrl) {
  nftConfigError = "Missing SEPOLIA_RPC_URL in backend/.env";
} else if (!privateKey) {
  nftConfigError = "Missing PRIVATE_KEY in backend/.env";
} else {
  if (!privateKey.startsWith("0x")) {
    privateKey = "0x" + privateKey;
  }
  const pkRegex = /^0x[0-9a-fA-F]{64}$/;
  if (!pkRegex.test(privateKey)) {
    nftConfigError = `PRIVATE_KEY must be 0x + 64 hex chars.`;
  } else {
    provider = new ethers.JsonRpcProvider(rpcUrl);
    wallet = new ethers.Wallet(privateKey, provider);
    const abiPath = path.join(process.cwd(), "src", "lib", "edunft.abi.json");
    const abi = JSON.parse(fs.readFileSync(abiPath, "utf8"));
    nftContract = new ethers.Contract(nftAddress, abi, wallet);
  }
}

if (nftConfigError) {
  console.warn(`[EduDegreeNFT] ${nftConfigError} (ERC-721 minting disabled until configured)`);
}

export { provider, wallet, nftContract, nftAddress, nftConfigError };
