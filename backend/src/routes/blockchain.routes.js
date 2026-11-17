import { Router } from "express";
import { contract as eduChain, provider, contractAddress, configError } from "../lib/educhain.js";
import { nftContract, nftAddress } from "../lib/edunft.js";
import Student from "../models/Student.js";
import Record from "../models/Record.js";
import Certificate from "../models/Certificate.js";
import VerifyLog from "../models/VerifyLog.js";

const r = Router();

// GET /api/blockchain/status
// Public status endpoint for Auth & Blockchain Explorer pages
r.get("/status", async (_req, res) => {
  try {
    const [studentCount, recordCount, certCount, verifyCount] = await Promise.all([
      Student.countDocuments(),
      Record.countDocuments(),
      Certificate.countDocuments(),
      VerifyLog.countDocuments(),
    ]);

    let rpcConnected = false;
    let blockNumber = null;
    let chainId = 11155111; // Sepolia default
    let networkName = "Sepolia Testnet";
    let onChainRecords = null;
    let onChainCertificates = null;
    let nextNftTokenId = null;

    if (provider) {
      try {
        const [bn, net] = await Promise.all([
          provider.getBlockNumber(),
          provider.getNetwork(),
        ]);
        rpcConnected = true;
        blockNumber = bn;
        chainId = Number(net.chainId);
        networkName = chainId === 11155111 ? "Sepolia Testnet" : net.name || `Chain #${chainId}`;

        if (eduChain) {
          try {
            const [rc, cc] = await Promise.all([
              eduChain.recordsCount(),
              eduChain.certificatesCount(),
            ]);
            onChainRecords = Number(rc);
            onChainCertificates = Number(cc);
          } catch {
            // contract view optional
          }
        }
        if (nftContract) {
          try {
            const nt = await nftContract.nextTokenId();
            nextNftTokenId = Number(nt);
          } catch {
            // optional
          }
        }
      } catch {
        rpcConnected = false;
      }
    }

    res.json({
      network: {
        name: networkName,
        chainId,
        rpcConnected,
        blockNumber,
        configWarning: configError || null,
      },
      contracts: [
        {
          name: "EduChain",
          standard: "ERC-721 + Academic Records",
          address: contractAddress,
          purpose: "Lưu trữ điểm số học tập (addRecord) và phát hành văn bằng (issueCertificate) on-chain",
        },
        {
          name: "EduDegreeNFT",
          standard: "ERC-721 URIStorage",
          address: nftAddress,
          purpose: "Mint văn bằng tốt nghiệp dưới dạng NFT gắn metadata IPFS/Pinata",
        },
        {
          name: "MultiSigEduChain",
          standard: "M-of-N Multi-Signature",
          address: process.env.MULTISIG_EDUCHAIN_CONTRACT || null,
          purpose: "Phê duyệt đa chữ ký (Hội đồng khoa / Giảng viên / Đào tạo) trước khi ghi nhận dữ liệu",
        },
        {
          name: "ZKProofEduChain",
          standard: "Zero-Knowledge Commitment",
          address: process.env.ZK_EDUCHAIN_CONTRACT || null,
          purpose: "Xác minh điều kiện học tập (tuổi, GPA, tốt nghiệp) bằng Commitment Hash mà không lộ dữ liệu gốc",
        },
      ],
      stats: {
        students: studentCount,
        records: recordCount,
        certificates: certCount,
        verifications: verifyCount,
        onChainRecords,
        onChainCertificates,
        nextNftTokenId,
      },
    });
  } catch (e) {
    console.error("Blockchain status error:", e);
    res.status(500).json({ message: e.message || "Failed to load blockchain status" });
  }
});

// GET /api/blockchain/transactions
// Combined ledger of on-chain records & NFT certificates
r.get("/transactions", async (req, res) => {
  try {
    const q = (req.query.q || "").toString().trim().toLowerCase();

    const [records, certs, students] = await Promise.all([
      Record.find().sort({ createdAt: -1 }).limit(100),
      Certificate.find().sort({ createdAt: -1 }).limit(100),
      Student.find().select("fullName code wallet major"),
    ]);

    const studentMap = new Map(students.map((s) => [String(s._id), s]));

    const txList = [];

    for (const rec of records) {
      const stu = studentMap.get(String(rec.studentId));
      txList.push({
        id: String(rec._id),
        kind: "record",
        method: "EduChain.addRecord()",
        title: rec.subject,
        detail: `Điểm: ${rec.grade} • ${rec.semester}`,
        studentName: stu?.fullName || "—",
        studentCode: stu?.code || "—",
        wallet: stu?.wallet || null,
        txHash: rec.txHash || null,
        ipfsCid: null,
        nftTokenId: null,
        createdAt: rec.createdAt,
      });
    }

    for (const cert of certs) {
      const stu = studentMap.get(String(cert.studentId));
      txList.push({
        id: String(cert._id),
        kind: "certificate",
        method: cert.nftTokenId ? "EduDegreeNFT.mintDegree()" : "EduChain.issueCertificate()",
        title: cert.type,
        detail: cert.nftTokenId
          ? `ERC-721 Token #${cert.nftTokenId} (${cert.nftCode || "NFT"})`
          : `Mã nội bộ: ${cert.nftCode || "—"}`,
        studentName: stu?.fullName || "—",
        studentCode: stu?.code || "—",
        wallet: stu?.wallet || null,
        txHash: cert.nftTxHash || cert.txHash || null,
        eduTxHash: cert.txHash || null,
        ipfsCid: cert.ipfsCid || null,
        metadataCid: cert.metadataCid || null,
        nftTokenId: cert.nftTokenId || null,
        createdAt: cert.createdAt || cert.date,
      });
    }

    txList.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    const filtered = q
      ? txList.filter((item) =>
          [
            item.txHash,
            item.eduTxHash,
            item.ipfsCid,
            item.studentCode,
            item.studentName,
            item.title,
          ]
            .filter(Boolean)
            .some((v) => String(v).toLowerCase().includes(q))
        )
      : txList;

    res.json({ transactions: filtered.slice(0, 50) });
  } catch (e) {
    console.error("Blockchain transactions error:", e);
    res.status(500).json({ message: e.message || "Failed to load transactions" });
  }
});

export default r;
