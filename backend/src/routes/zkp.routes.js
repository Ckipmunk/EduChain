import express from "express";
import zkpService from "../lib/zkp.js";

const router = express.Router();

/**
 * POST /api/zkp/generate-proof
 * Tạo zero-knowledge commitment proof
 */
router.post("/generate-proof", async (req, res) => {
  try {
    const {
      proofType,
      ageThreshold,
      dob,
      gpa,
      minimumGpa,
      studentCode,
      degreeType,
      universityName,
      graduationYear,
      customAttribute,
      secretValue,
      condition,
    } = req.body;

    if (!proofType) {
      return res.status(400).json({ message: "proofType là bắt buộc" });
    }

    const proofData = await zkpService.generateProof(proofType, {
      ageThreshold,
      dob,
      gpa,
      minimumGpa,
      studentCode,
      degreeType,
      universityName,
      graduationYear,
      customAttribute,
      secretValue,
      condition,
    });

    res.json({
      proof: proofData.proof,
      proofHash: proofData.proofHash,
      commitment: proofData.commitment,
      salt: proofData.salt,
      publicInputs: proofData.publicInputs,
      verified: proofData.verified,
      isSatisfied: proofData.isSatisfied,
      message: "Tạo Zero-Knowledge Proof thành công",
    });
  } catch (error) {
    console.error("Lỗi tạo proof:", error);
    res.status(400).json({ message: error.message || "Lỗi tạo proof" });
  }
});

/**
 * POST /api/zkp/verify-proof
 * Xác thực zero-knowledge proof
 */
router.post("/verify-proof", async (req, res) => {
  try {
    const { proof, publicInputs } = req.body;

    if (!proof || !publicInputs) {
      return res.status(400).json({ message: "proof và publicInputs là bắt buộc" });
    }

    const result = await zkpService.verifyProof(proof, publicInputs);
    res.json(result);
  } catch (error) {
    console.error("Lỗi xác thực proof:", error);
    res.status(400).json({ message: error.message || "Lỗi xác thực proof" });
  }
});

/**
 * POST /api/zkp/validate-age
 */
router.post("/validate-age", async (req, res) => {
  try {
    const { dob, minimumAge } = req.body;
    if (!dob || !minimumAge) {
      return res.status(400).json({ message: "dob và minimumAge là bắt buộc" });
    }
    const result = await zkpService.validateAge(dob, minimumAge);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message || "Lỗi xác thực tuổi" });
  }
});

/**
 * POST /api/zkp/validate-gpa
 */
router.post("/validate-gpa", async (req, res) => {
  try {
    const { gpa, minimumGpa } = req.body;
    if (gpa === undefined || minimumGpa === undefined) {
      return res.status(400).json({ message: "gpa và minimumGpa là bắt buộc" });
    }
    const result = await zkpService.validateGPA(gpa, minimumGpa);
    res.json(result);
  } catch (error) {
    res.status(400).json({ message: error.message || "Lỗi xác thực GPA" });
  }
});

export default router;
