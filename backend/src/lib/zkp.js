import crypto from "crypto";
import { ethers } from "ethers";

/**
 * Zero-Knowledge Proof Service (Commitment-based ZKP simulation for EduChain)
 * Computes cryptographic commitments: keccak256(abi.encodePacked(secret, salt))
 * so predicates (age >= threshold, GPA >= min, graduation) are verified
 * without exposing raw sensitive attributes in publicInputs.
 */
class ZKProofService {
  constructor() {
    this.proofs = new Map();
    this.proofCounter = 0;
  }

  _generateSalt() {
    return "0x" + crypto.randomBytes(32).toString("hex");
  }

  _computeCommitment(secretString, salt) {
    return ethers.keccak256(
      ethers.solidityPacked(["string", "bytes32"], [String(secretString), salt])
    );
  }

  /**
   * Generate a zero-knowledge proof
   * @param {string} proofType - age | graduation | gpa | custom
   * @param {object} data - Private & public parameters
   */
  async generateProof(proofType, data = {}) {
    const proofId = `zkp_${++this.proofCounter}_${crypto.randomBytes(3).toString("hex")}`;
    const salt = this._generateSalt();

    let built;
    switch (proofType) {
      case "age":
        built = this._generateAgeProof(data, salt);
        break;
      case "graduation":
        built = this._generateGraduationProof(data, salt);
        break;
      case "gpa":
        built = this._generateGPAProof(data, salt);
        break;
      case "custom":
        built = this._generateCustomProof(data, salt);
        break;
      default:
        throw new Error("Loại proof không hợp lệ (age, graduation, gpa, custom)");
    }

    const proofHash = ethers.keccak256(
      ethers.toUtf8Bytes(
        JSON.stringify({
          id: proofId,
          type: proofType,
          commitment: built.commitment,
          publicInputs: built.publicInputs,
        })
      )
    );

    const record = {
      id: proofId,
      type: proofType,
      timestamp: new Date(),
      commitment: built.commitment,
      salt,
      proofHash,
      publicInputs: built.publicInputs,
      isSatisfied: built.isSatisfied,
      verified: false,
    };

    this.proofs.set(proofId, record);

    return {
      success: true,
      proof: proofId,
      proofHash,
      commitment: built.commitment,
      salt,
      publicInputs: built.publicInputs,
      verified: false,
      isSatisfied: built.isSatisfied,
    };
  }

  /**
   * Verify a zero-knowledge proof against stored commitment & publicInputs
   */
  async verifyProof(proofId, publicInputs) {
    const proof = this.proofs.get(proofId);
    if (!proof) {
      throw new Error("Không tìm thấy Proof trong bộ nhớ hệ thống");
    }

    const inputsMatch =
      JSON.stringify(proof.publicInputs) === JSON.stringify(publicInputs);
    const commitmentMatch =
      publicInputs?.commitment === proof.commitment;
    const predicateOk = Boolean(proof.isSatisfied);

    const isValid = inputsMatch && commitmentMatch && predicateOk;
    if (isValid) {
      proof.verified = true;
    }

    return {
      success: true,
      verified: isValid,
      commitmentValid: inputsMatch && commitmentMatch,
      predicateSatisfied: predicateOk,
      proofId,
      proofHash: proof.proofHash,
      timestamp: new Date(),
    };
  }

  async validateAge(dob, minimumAge = 18) {
    return this.generateProof("age", { dob, ageThreshold: minimumAge });
  }

  async validateGPA(gpa, minimumGpa = 3.2) {
    return this.generateProof("gpa", { gpa, minimumGpa });
  }

  getProof(proofId) {
    return this.proofs.get(proofId);
  }

  getAllProofs() {
    return Array.from(this.proofs.values()).map(({ salt: _s, ...rest }) => rest);
  }

  _generateAgeProof(data, salt) {
    const minimumAge = Number(data.ageThreshold ?? data.minimumAge ?? 18);
    const dobStr = data.dob || "2003-01-20";
    const birthDate = new Date(dobStr);
    if (Number.isNaN(birthDate.getTime())) {
      throw new Error("Ngày sinh (dob) không hợp lệ");
    }

    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }

    const isSatisfied = age >= minimumAge;
    // Commitment hides exact DOB
    const commitment = this._computeCommitment(`dob:${dobStr}`, salt);

    return {
      commitment,
      isSatisfied,
      publicInputs: {
        scheme: "Keccak256-Age-Commitment",
        predicate: `age >= ${minimumAge}`,
        minimumAge,
        isSatisfied,
        commitment,
        disclosedFields: ["minimumAge", "isSatisfied", "commitment"],
        hiddenFields: ["dob", "exactAge"],
      },
    };
  }

  _generateGPAProof(data, salt) {
    const minimumGpa = Number(data.minimumGpa ?? 3.2);
    const gpa = Number(data.gpa ?? 3.6);
    if (Number.isNaN(gpa) || gpa < 0 || gpa > 4.0) {
      throw new Error("GPA phải nằm trong khoảng 0.0 - 4.0");
    }

    const isSatisfied = gpa >= minimumGpa;
    const commitment = this._computeCommitment(`gpa:${gpa.toFixed(2)}`, salt);

    return {
      commitment,
      isSatisfied,
      publicInputs: {
        scheme: "Keccak256-GPA-Range-Commitment",
        predicate: `GPA >= ${minimumGpa.toFixed(2)}`,
        minimumGpa,
        isSatisfied,
        commitment,
        disclosedFields: ["minimumGpa", "isSatisfied", "commitment"],
        hiddenFields: ["exactGpa", "transcriptScores"],
      },
    };
  }

  _generateGraduationProof(data, salt) {
    const studentCode = data.studentCode || "24021452";
    const degreeType = data.degreeType || "Kỹ sư Công nghệ Blockchain";
    const universityName = data.universityName || "Khoa CNTT — Bộ môn Công nghệ Blockchain";
    const graduationYear = Number(data.graduationYear || 2026);
    const isGraduated = data.isGraduated !== false;

    const commitment = this._computeCommitment(
      `grad:${studentCode}:${degreeType}:${graduationYear}`,
      salt
    );

    return {
      commitment,
      isSatisfied: isGraduated,
      publicInputs: {
        scheme: "Keccak256-Credential-Commitment",
        predicate: "valid_graduation_credential == true",
        degreeType,
        universityName,
        graduationYear,
        isSatisfied: isGraduated,
        commitment,
        disclosedFields: ["degreeType", "universityName", "graduationYear", "isSatisfied", "commitment"],
        hiddenFields: ["studentCode", "studentName", "detailedGrades"],
      },
    };
  }

  _generateCustomProof(data, salt) {
    const attribute = (data.customAttribute || data.attribute || "Blockchain Lab Member").trim();
    const secretValue = (data.secretValue ?? data.value ?? "verified_member").toString();
    const condition = (data.condition || "membership == true").trim();

    const isSatisfied = Boolean(secretValue);
    const commitment = this._computeCommitment(`${attribute}:${secretValue}`, salt);

    return {
      commitment,
      isSatisfied,
      publicInputs: {
        scheme: "Keccak256-Attribute-Commitment",
        attribute,
        condition,
        isSatisfied,
        commitment,
        disclosedFields: ["attribute", "condition", "isSatisfied", "commitment"],
        hiddenFields: ["secretValue"],
      },
    };
  }
}

export default new ZKProofService();
