import React, { useEffect, useState } from "react";
import { FileText, Check, Hash, Eye, ExternalLink, X } from "lucide-react";
import api from "../lib/api.js";

const BLOCKCHAIN_SUBJECTS = [
  "Công nghệ Blockchain & Ứng dụng",
  "Hợp đồng thông minh (Solidity)",
  "Mật mã học & Zero-Knowledge Proof",
  "Hệ thống phân tán & Đồng thuận",
  "Phát triển DApp & Web3",
];

export default function Records() {
  const [students, setStudents] = useState([]);
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [searchCode, setSearchCode] = useState("");

  const [subject, setSubject] = useState("");
  const [grade, setGrade] = useState("");
  const [semester, setSemester] = useState("HK1 2025-2026");

  const [detailRecord, setDetailRecord] = useState(null);

  useEffect(() => {
    (async () => {
      try {
        const sRes = await api.get("/api/students");
        setStudents(sRes.data || []);
      } catch (err) {
        console.error("API error (students):", err.response?.data || err.message);
      }
    })();
  }, []);

  const handleSearchStudent = async () => {
    setError("");
    setRecords([]);
    setSelectedStudent(null);

    const code = searchCode.trim();
    if (!code) {
      setError("Vui lòng nhập mã sinh viên để tìm.");
      return;
    }

    const s = students.find((st) => st.code === code);
    if (!s) {
      setError(`Không tìm thấy sinh viên với mã: ${code}`);
      return;
    }

    setSelectedStudent(s);
    await loadRecords(s._id);
  };

  const loadRecords = async (studentId) => {
    try {
      setLoading(true);
      setError("");
      const rRes = await api.get(`/api/records/${studentId}`);
      setRecords(rRes.data || []);
    } catch (err) {
      console.error("API error (records):", err.response?.data || err.message);
      setError(err.response?.data?.message || "Không tải được dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  const onAddRecord = async (e) => {
    e.preventDefault();
    if (!selectedStudent) {
      setError("Vui lòng chọn sinh viên trước khi ghi điểm.");
      return;
    }
    if (!subject || !grade) {
      setError("Vui lòng nhập môn học và điểm.");
      return;
    }

    try {
      setError("");
      setLoading(true);
      await api.post("/api/records", {
        studentId: selectedStudent._id,
        subject,
        grade: Number(grade),
        semester,
      });

      await loadRecords(selectedStudent._id);

      setSubject("");
      setGrade("");
      setSemester("HK1 2025-2026");
    } catch (err) {
      console.error("API error (add record):", err.response?.data || err.message);
      setError(err.response?.data?.message || "Ghi điểm thất bại");
    } finally {
      setLoading(false);
    }
  };

  const shortHash = (h) =>
    typeof h === "string" && h.length > 16
      ? `${h.slice(0, 10)}...${h.slice(-6)}`
      : h;

  return (
    <div>
      <h2 className="page-title">Cập nhật Học bạ &amp; Điểm On-Chain</h2>

      <section className="panel">
        <h3 className="panel-title">Thông tin sinh viên</h3>

        <div className="form-group" style={{ marginBottom: 16 }}>
          <label>Tìm sinh viên theo Mã SV</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="input"
              placeholder="Nhập mã SV, ví dụ: 24021452"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
            />
            <button
              className="btn-primary"
              type="button"
              style={{ width: 120 }}
              onClick={handleSearchStudent}
            >
              Tìm
            </button>
          </div>
          {selectedStudent && (
            <div className="note" style={{ marginTop: 8 }}>
              Đang chọn:{" "}
              <strong>
                {selectedStudent.fullName} ({selectedStudent.code})
              </strong>{" "}
              • {selectedStudent.major || "Công nghệ Blockchain"}
            </div>
          )}
        </div>

        {selectedStudent ? (
          <>
            <div className="student-head">
              <div className="avatar-lg">
                {selectedStudent.fullName
                  ?.split(" ")
                  .slice(-2)
                  .map((s) => s[0])
                  .join("") || "SV"}
              </div>

              <div className="student-meta">
                <div className="student-name">{selectedStudent.fullName}</div>
                <div className="student-id">
                  Mã SV: {selectedStudent.code} • {selectedStudent.major || "Công nghệ Blockchain"}
                </div>

                <div className="student-row">
                  <Hash size={16} color="#9aa2b1" />
                  <code className="chip mono">
                    {selectedStudent.wallet || "Chưa được gán ví"}
                  </code>
                  {selectedStudent.wallet ? (
                    <span className="ok">
                      <Check size={14} /> Đã gắn ví EVM
                    </span>
                  ) : (
                    <span style={{ fontSize: 12, color: "#d97706", fontWeight: 600 }}>
                      Chưa liên kết ví (ghi theo ZeroAddress)
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="divider" />

            <h3 className="sub">Thêm điểm mới lên Smart Contract (EduChain.addRecord)</h3>

            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 12 }}>
              {BLOCKCHAIN_SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  className="chip"
                  style={{ cursor: "pointer" }}
                  onClick={() => setSubject(subj)}
                >
                  + {subj}
                </button>
              ))}
            </div>

            <form className="form-3" onSubmit={onAddRecord}>
              <label className="form-group">
                <span>Môn học</span>
                <input
                  className="input"
                  list="blockchain-subjects"
                  placeholder="Công nghệ Blockchain & Ứng dụng"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <datalist id="blockchain-subjects">
                  {BLOCKCHAIN_SUBJECTS.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </label>

              <label className="form-group">
                <span>Điểm số (0 - 10)</span>
                <input
                  className="input"
                  type="number"
                  step="0.1"
                  min="0"
                  max="10"
                  placeholder="9.5"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                />
              </label>

              <label className="form-group">
                <span>Học kỳ</span>
                <select
                  className="select"
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                >
                  <option>HK1 2024-2025</option>
                  <option>HK2 2024-2025</option>
                  <option>HK1 2025-2026</option>
                  <option>HK2 2025-2026</option>
                  <option>HK1 2026-2027</option>
                </select>
              </label>

              <button
                className="btn-primary"
                style={{ width: 220 }}
                disabled={loading}
              >
                {loading ? "Đang ghi..." : "Ghi lên Blockchain"}
              </button>
            </form>

            {error && (
              <div className="note hint" style={{ marginTop: 12 }}>
                {error}
              </div>
            )}
          </>
        ) : (
          <div className="muted">
            Vui lòng nhập mã sinh viên (ví dụ: <b>24021452</b>) và bấm <b>Tìm</b> để bắt đầu cập nhật điểm.
          </div>
        )}
      </section>

      <section className="panel">
        <h3 className="panel-title">Lịch sử điểm đã ghi On-Chain</h3>

        {loading && <div className="muted">Đang tải...</div>}
        {!loading && selectedStudent && records.length === 0 && (
          <div className="muted">Chưa có bản ghi điểm cho sinh viên này.</div>
        )}
        {!selectedStudent && (
          <div className="muted">
            Chưa có sinh viên nào được chọn. Hãy tìm theo mã SV phía trên.
          </div>
        )}

        {selectedStudent && (
          <div className="list">
            {records.map((r, i) => (
              <div className="item item-hover" key={r._id || i}>
                <div className="item-left">
                  <div className="icon-ghost icon-indigo">
                    <FileText />
                  </div>
                  <div>
                    <div className="item-title">{r.subject}</div>
                    <div className="item-sub">
                      {r.semester} •{" "}
                      {new Date(r.createdAt || r.date).toLocaleDateString("vi-VN")}
                    </div>
                  </div>
                </div>

                <div className="item-right">
                  <div className="score">{r.grade}</div>
                  <code className="chip mono">
                    {shortHash(r.txHash || r.hash) || "—"}
                  </code>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Xem chi tiết giao dịch On-Chain"
                    onClick={() => setDetailRecord(r)}
                  >
                    <Eye size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {detailRecord && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15,23,42,0.6)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 50,
          }}
          onClick={() => setDetailRecord(null)}
        >
          <div
            className="panel"
            style={{ maxWidth: 560, width: "92%", marginBottom: 0 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
              }}
            >
              <h3 className="panel-title" style={{ margin: 0 }}>
                Chi tiết Giao dịch Học bạ (On-Chain)
              </h3>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setDetailRecord(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="list">
              <div className="item">
                <span>Môn học</span>
                <strong>{detailRecord.subject}</strong>
              </div>
              <div className="item">
                <span>Điểm số</span>
                <strong className="score" style={{ fontSize: 18 }}>
                  {detailRecord.grade}
                </strong>
              </div>
              <div className="item">
                <span>Học kỳ</span>
                <span>{detailRecord.semester}</span>
              </div>
              <div className="item">
                <span>Hàm Smart Contract</span>
                <code className="chip mono">EduChain.addRecord()</code>
              </div>
              <div className="item" style={{ flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
                <span>Transaction Hash</span>
                <code className="chip mono" style={{ wordBreak: "break-all" }}>
                  {detailRecord.txHash || "Chưa có txHash"}
                </code>
              </div>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              {detailRecord.txHash && (
                <a
                  href={`https://sepolia.etherscan.io/tx/${detailRecord.txHash}`}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-primary"
                  style={{ textDecoration: "none" }}
                >
                  <ExternalLink size={16} />
                  Xem trên Sepolia Etherscan
                </a>
              )}
              <button
                type="button"
                className="btn-secondary"
                style={{ width: 120 }}
                onClick={() => setDetailRecord(null)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
