import { Router } from "express";
import Record from "../models/Record.js";
import VerifyLog from "../models/VerifyLog.js";
import Certificate from "../models/Certificate.js";
import ShareToken from "../models/ShareToken.js";
import Student from "../models/Student.js";
import { authGuard } from "../lib/auth.js";
import crypto from "crypto";

const r = Router();

// 🔹 Tạo link chia sẻ riêng tư (chỉ user đã đăng nhập – sinh viên)
r.post("/share", authGuard, async (req, res) => {
  try {
    console.log("POST /api/verify/share body =", req.body);

    const { credentialHash, ttlHours } = req.body || {};
    if (!credentialHash || typeof credentialHash !== "string") {
      return res.status(400).json({ message: "Missing credentialHash" });
    }

    const hours =
      typeof ttlHours === "number" && ttlHours > 0 ? ttlHours : 48;

    const token = crypto.randomBytes(24).toString("hex");

    await ShareToken.create({
      token,
      credentialHash,
      expiresAt: new Date(Date.now() + hours * 3600 * 1000),
      limit: 5,
      used: 0,
    });

    res.json({ token });
  } catch (e) {
    console.error("Error in /share:", e);
    res
      .status(400)
      .json({ message: e.message || "Cannot create share link" });
  }
});

// 🔹 Doanh nghiệp dùng token để lấy hash thực
r.get("/shared/:token", async (req, res) => {
  try {
    const token = req.params.token;
    const share = await ShareToken.findOne({ token });

    if (!share) {
      return res.status(404).json({ message: "Link chia sẻ không hợp lệ" });
    }

    if (new Date() > share.expiresAt) {
      return res.status(400).json({ message: "Link đã hết hạn" });
    }

    if (share.limit && share.used >= share.limit) {
      return res
        .status(400)
        .json({ message: "Link đã vượt quá số lần sử dụng" });
    }

    share.used += 1;
    await share.save();

    res.json({ credentialHash: share.credentialHash });
  } catch (e) {
    console.error("Error in /shared:", e);
    res
      .status(400)
      .json({ message: e.message || "Cannot use shared link" });
  }
});

// 🔹 Verify hash (và trả luôn info certificate để show NFT)
r.post("/hash", async (req, res) => {
  const { hash, company } = req.body || {};
  const isHex = typeof hash === "string" && /^0x[a-fA-F0-9]{6,}$/.test(hash);

  let result = "invalid";
  let targetType = null;
  let targetId = null;
  let certificate = null;
  let record = null;

  const formatCertificate = async (cert) => {
    const stu = await Student.findById(cert.studentId).select("fullName code major wallet");
    return {
      id: cert._id,
      type: cert.type,
      date: cert.date,
      ipfsCid: cert.ipfsCid || null,
      metadataCid: cert.metadataCid || null,
      txHash: cert.txHash || null,
      nftCode: cert.nftCode || null,
      nftContract: cert.nftContract || null,
      nftTokenId: cert.nftTokenId || null,
      nftTxHash: cert.nftTxHash || null,
      studentName: stu?.fullName || null,
      studentCode: stu?.code || null,
      studentMajor: stu?.major || null,
      studentWallet: stu?.wallet || null,
    };
  };

  try {
    if (isHex) {
      const rec = await Record.findOne({ txHash: hash });
      const cert = !rec
        ? await Certificate.findOne({ $or: [{ txHash: hash }, { nftTxHash: hash }] })
        : null;

      if (rec) {
        const stu = await Student.findById(rec.studentId).select("fullName code major wallet");
        result = "valid";
        targetType = "record";
        targetId = rec._id;
        record = {
          id: rec._id,
          subject: rec.subject,
          grade: rec.grade,
          semester: rec.semester,
          txHash: rec.txHash,
          createdAt: rec.createdAt,
          studentName: stu?.fullName || null,
          studentCode: stu?.code || null,
          studentMajor: stu?.major || null,
          studentWallet: stu?.wallet || null,
        };
      } else if (cert) {
        result = "valid";
        targetType = "certificate";
        targetId = cert._id;
        certificate = await formatCertificate(cert);
      }
    } else if (typeof hash === "string" && hash.length > 10) {
      // non-hex -> thử coi như IPFS CID (file hoặc metadata)
      const cert = await Certificate.findOne({
        $or: [{ ipfsCid: hash }, { metadataCid: hash }],
      });
      if (cert) {
        result = "valid";
        targetType = "certificate";
        targetId = cert._id;
        certificate = await formatCertificate(cert);
      }
    }

    const log = await VerifyLog.create({
      input: hash || "",
      result,
      company: company || null,
      targetType,
      targetId,
    });

    res.json({ result, targetType, targetId, logId: log.id, certificate, record });
  } catch (e) {
    console.error("Error in /hash:", e);
    res.status(400).json({ message: e.message || "Verify failed" });
  }
});

export default r;
