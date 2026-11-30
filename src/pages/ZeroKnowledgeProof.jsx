import React, { useState } from "react";
import "../styles/student.css";
import "../styles/zkp.css";

import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

const ZeroKnowledgeProof = () => {
  const [zkpForm, setZkpForm] = useState({
    proofType: "age",
    dob: "2003-01-20",
    ageThreshold: 18,
    gpa: 3.65,
    minimumGpa: 3.2,
    studentCode: "24021452",
    degreeType: "Kỹ sư Công nghệ Blockchain",
    universityName: "Khoa CNTT — Bộ môn Công nghệ Blockchain",
    graduationYear: 2026,
    customAttribute: "Thành viên Lab Blockchain",
    secretValue: "LAB-MEMBER-2026",
    condition: "membership == true",
  });

  const [zkpResults, setZkpResults] = useState(null);
  const [verifyMeta, setVerifyMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setZkpForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const generateProof = async () => {
    setLoading(true);
    setError("");
    setVerifyMeta(null);
    try {
      const response = await fetch(`${API_BASE}/api/zkp/generate-proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proofType: zkpForm.proofType,
          dob: zkpForm.dob,
          ageThreshold: parseInt(zkpForm.ageThreshold, 10),
          gpa: parseFloat(zkpForm.gpa),
          minimumGpa: parseFloat(zkpForm.minimumGpa),
          studentCode: zkpForm.studentCode,
          degreeType: zkpForm.degreeType,
          universityName: zkpForm.universityName,
          graduationYear: parseInt(zkpForm.graduationYear, 10),
          customAttribute: zkpForm.customAttribute,
          secretValue: zkpForm.secretValue,
          condition: zkpForm.condition,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Lỗi tạo proof");

      setZkpResults({
        proof: data.proof,
        proofHash: data.proofHash,
        commitment: data.commitment,
        salt: data.salt,
        publicInputs: data.publicInputs,
        verified: data.verified,
        isSatisfied: data.isSatisfied,
        timestamp: new Date().toLocaleString("vi-VN"),
      });
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra khi tạo proof");
    } finally {
      setLoading(false);
    }
  };

  const verifyProof = async () => {
    if (!zkpResults) return;

    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/zkp/verify-proof`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          proof: zkpResults.proof,
          publicInputs: zkpResults.publicInputs,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Lỗi xác thực proof");

      setZkpResults((prev) => ({
        ...prev,
        verified: data.verified,
      }));
      setVerifyMeta({
        commitmentValid: data.commitmentValid,
        predicateSatisfied: data.predicateSatisfied,
        verifiedAt: new Date(data.timestamp).toLocaleString("vi-VN"),
      });
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra khi xác thực proof");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <Topbar />

        <div className="container">
          <div className="zkp-container">
            <div className="zkp-header">
              <h1>🔐 Zero-Knowledge Proof (ZKP)</h1>
              <p>
                Chứng minh điều kiện học tập bằng Commitment Keccak-256 mà không tiết lộ dữ liệu nhạy cảm gốc
              </p>
            </div>

            <div className="zkp-content">
              <div className="zkp-form-section">
                <h2>1. Prover — Tạo Commitment &amp; Proof</h2>

                <div className="form-group">
                  <label>Loại Proof</label>
                  <select
                    name="proofType"
                    value={zkpForm.proofType}
                    onChange={handleFormChange}
                  >
                    <option value="age">Chứng minh độ tuổi ≥ ngưỡng (ẩn Ngày sinh)</option>
                    <option value="gpa">Chứng minh GPA ≥ ngưỡng (ẩn điểm chi tiết)</option>
                    <option value="graduation">Chứng minh Tốt nghiệp hợp lệ (ẩn Mã SV)</option>
                    <option value="custom">Thuộc tính tùy chỉnh (ẩn Secret Value)</option>
                  </select>
                </div>

                {zkpForm.proofType === "age" && (
                  <>
                    <div className="form-group">
                      <label>Ngày sinh (Private Input — không công khai)</label>
                      <input
                        type="date"
                        name="dob"
                        value={zkpForm.dob}
                        onChange={handleFormChange}
                      />
                    </div>
                    <div className="form-group">
                      <label>Ngưỡng tuổi công khai (Public Predicate)</label>
                      <input
                        type="number"
                        name="ageThreshold"
                        value={zkpForm.ageThreshold}
                        onChange={handleFormChange}
                        min="1"
                        max="100"
                      />
                    </div>
                  </>
                )}

                {zkpForm.proofType === "gpa" && (
                  <>
                    <div className="form-group">
                      <label>GPA hiện tại (0.0 - 4.0, Private Input — không công khai)</label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="4"
                        name="gpa"
                        value={zkpForm.gpa}
                        onChange={handleFormChange}
                      />
                    </div>
                    <div className="form-group">
                      <label>Ngưỡng GPA yêu cầu (Public Predicate)</label>
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        max="4"
                        name="minimumGpa"
                        value={zkpForm.minimumGpa}
                        onChange={handleFormChange}
                      />
                    </div>
                  </>
                )}

                {zkpForm.proofType === "graduation" && (
                  <>
                    <div className="form-group">
                      <label>Mã sinh viên (Private Input — ẩn trong Commitment)</label>
                      <input
                        type="text"
                        name="studentCode"
                        value={zkpForm.studentCode}
                        onChange={handleFormChange}
                      />
                    </div>
                    <div className="form-group">
                      <label>Văn bằng (Public Input)</label>
                      <input
                        type="text"
                        name="degreeType"
                        value={zkpForm.degreeType}
                        onChange={handleFormChange}
                      />
                    </div>
                    <div className="form-group">
                      <label>Năm tốt nghiệp</label>
                      <input
                        type="number"
                        name="graduationYear"
                        value={zkpForm.graduationYear}
                        onChange={handleFormChange}
                      />
                    </div>
                  </>
                )}

                {zkpForm.proofType === "custom" && (
                  <>
                    <div className="form-group">
                      <label>Tên thuộc tính (Public)</label>
                      <input
                        type="text"
                        name="customAttribute"
                        value={zkpForm.customAttribute}
                        onChange={handleFormChange}
                        placeholder="Ví dụ: Thành viên Lab Blockchain"
                      />
                    </div>
                    <div className="form-group">
                      <label>Giá trị bí mật (Private Secret)</label>
                      <input
                        type="text"
                        name="secretValue"
                        value={zkpForm.secretValue}
                        onChange={handleFormChange}
                        placeholder="Giá trị chỉ Prover biết"
                      />
                    </div>
                    <div className="form-group">
                      <label>Điều kiện chứng minh (Public Condition)</label>
                      <input
                        type="text"
                        name="condition"
                        value={zkpForm.condition}
                        onChange={handleFormChange}
                      />
                    </div>
                  </>
                )}

                <button
                  className="btn btn-primary"
                  onClick={generateProof}
                  disabled={loading}
                >
                  {loading ? "Đang tạo Commitment & Proof..." : "Tạo Proof & Commitment"}
                </button>

                {error && (
                  <div className="alert alert-error" style={{ marginTop: 14 }}>
                    {error}
                  </div>
                )}
              </div>

              <div className="zkp-results-section">
                <h2>2. Verifier — Kết quả &amp; Xác thực</h2>

                {!zkpResults ? (
                  <div className="result-item">
                    <p style={{ margin: 0, color: "#475569", lineHeight: 1.6 }}>
                      Hệ thống tạo <strong>Commitment = keccak256(secret || salt)</strong>.{" "}
                      Verifier chỉ nhận được <strong>Commitment</strong> và{" "}
                      <strong>Public Inputs</strong> (kết quả điều kiện Đạt/Không đạt),
                      hoàn toàn không thấy ngày sinh, điểm GPA gốc hay mã bí mật.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="result-item">
                      <label>Trạng thái Verifier:</label>
                      <div
                        className={`status-badge ${
                          zkpResults.verified ? "verified" : "unverified"
                        }`}
                      >
                        {zkpResults.verified
                          ? "✓ Đã xác thực hợp lệ"
                          : zkpResults.isSatisfied
                          ? "⏳ Đủ điều kiện — Bấm Xác thực Proof"
                          : "✗ Không thỏa điều kiện (Predicate False)"}
                      </div>
                    </div>

                    <div className="result-item">
                      <label>Commitment Hash (Keccak-256):</label>
                      <div className="proof-value" style={{ wordBreak: "break-all" }}>
                        {zkpResults.commitment}
                      </div>
                    </div>

                    <div className="result-item">
                      <label>Salt bí mật (Prover giữ để đối chiếu):</label>
                      <div className="proof-value" style={{ wordBreak: "break-all" }}>
                        {zkpResults.salt}
                      </div>
                    </div>

                    <div className="result-item">
                      <label>Public Inputs (Dữ liệu công khai cho Verifier):</label>
                      <pre style={{ overflowX: "auto", fontSize: 12 }}>
                        {JSON.stringify(zkpResults.publicInputs, null, 2)}
                      </pre>
                    </div>

                    {verifyMeta && (
                      <div className="result-item">
                        <label>Chi tiết kiểm tra Verifier ({verifyMeta.verifiedAt}):</label>
                        <div style={{ fontSize: 13 }}>
                          • Khớp Commitment: <strong>{verifyMeta.commitmentValid ? "Hợp lệ ✓" : "Sai ✗"}</strong>
                          <br />
                          • Điều kiện Predicate: <strong>{verifyMeta.predicateSatisfied ? "Thỏa mãn ✓" : "Không đạt ✗"}</strong>
                        </div>
                      </div>
                    )}

                    <button
                      className="btn btn-secondary"
                      onClick={verifyProof}
                      disabled={loading}
                    >
                      {loading ? "Đang xác thực..." : "Xác thực Proof (Verifier Check)"}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ZeroKnowledgeProof;
