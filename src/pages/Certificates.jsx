import React, { useEffect, useState } from "react";
import { Award, Shield, QrCode, Hash, Upload, ExternalLink } from "lucide-react";
import api from "../lib/api.js";
import "../styles/certificates.css";

const CERT_TEMPLATES = [
  "Chứng chỉ Hoàn thành Bộ môn Công nghệ Blockchain",
  "Chứng chỉ Lập trình Smart Contract (Solidity)",
  "Chứng chỉ Nghiên cứu Zero-Knowledge Proof & Web3",
  "Bằng Kỹ sư Công nghệ Blockchain",
];

const PINATA_JWT = import.meta.env.VITE_PINATA_JWT;

export default function Certificates() {
  const [certs, setCerts] = useState([]);
  const [students, setStudents] = useState([]);
  const [searchCode, setSearchCode] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [type, setType] = useState("");
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [graduating, setGraduating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [visibleQrCertId, setVisibleQrCertId] = useState(null);

  // file NFT + trạng thái upload IPFS
  const [nftFile, setNftFile] = useState(null);
  const [ipfsUploading, setIpfsUploading] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/api/students");
        setStudents(res.data || []);
      } catch (err) {
        console.error("Lỗi khi tải students:", err);
      }
    })();
  }, []);

  const toggleQrCodeVisibility = (certId) => {
    setVisibleQrCertId((prevId) => (prevId === certId ? null : certId));
  };

  const handleSearchStudent = async () => {
    setError("");
    setMessage("");
    setCerts([]);
    setSelectedStudent(null);
    setVisibleQrCertId(null);

    const code = searchCode.trim();
    if (!code) {
      setError("Vui lòng nhập mã sinh viên để tìm.");
      return;
    }

    const found = students.find((s) => s.code === code);
    if (!found) {
      setError(`Không tìm thấy sinh viên với mã: ${code}`);
      return;
    }

    setSelectedStudent(found);
    await fetchCertificates(found._id);
  };

  const fetchCertificates = async (studentId) => {
    try {
      setLoading(true);
      setError("");
      const res = await api.get(`/api/certificates/${studentId}`);
      setCerts(res.data || []);
    } catch (err) {
      console.error("Lỗi khi tải certificates:", err);
      setError(err.response?.data?.message || "Không tải được dữ liệu");
    } finally {
      setLoading(false);
    }
  };

  // Upload NFT lên Pinata: trả về { fileCid, metadataCid }
  const uploadNftToPinata = async (certTypeLabel) => {
    if (!nftFile) return { fileCid: null, metadataCid: null };
    if (!PINATA_JWT) {
      throw new Error(
        "Thiếu VITE_PINATA_JWT trong .env (frontend). Hãy cấu hình JWT của Pinata."
      );
    }
    if (!selectedStudent) {
      throw new Error("Chưa chọn sinh viên.");
    }

    setIpfsUploading(true);
    try {
      // 1) Upload file (ảnh/PDF) lên IPFS
      const formData = new FormData();
      formData.append("file", nftFile, nftFile.name);

      const fileRes = await fetch(
        "https://api.pinata.cloud/pinning/pinFileToIPFS",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${PINATA_JWT}`,
          },
          body: formData,
        }
      );
      const fileJson = await fileRes.json();
      if (!fileRes.ok) {
        console.error("Pinata file error:", fileJson);
        throw new Error(fileJson.error || "Upload file lên Pinata thất bại");
      }
      const fileCid = fileJson.IpfsHash;

      // 2) Tạo metadata JSON chuẩn OpenSea + upload
      const issueDateStr =
        date || new Date().toISOString().slice(0, 10); // yyyy-mm-dd
      const metadata = {
        name: `${certTypeLabel} - ${selectedStudent.fullName}`,
        description: `Bằng cấp được cấp bởi EduChain Demo cho sinh viên ${selectedStudent.fullName} (${selectedStudent.code}).`,
        image: `ipfs://${fileCid}`,
        attributes: [
          { trait_type: "Student Code", value: selectedStudent.code },
          { trait_type: "Certificate Type", value: certTypeLabel },
          { trait_type: "Issued Date", value: issueDateStr },
        ],
      };

      const metaRes = await fetch(
        "https://api.pinata.cloud/pinning/pinJSONToIPFS",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${PINATA_JWT}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(metadata),
        }
      );
      const metaJson = await metaRes.json();
      if (!metaRes.ok) {
        console.error("Pinata JSON error:", metaJson);
        throw new Error(
          metaJson.error || "Upload metadata JSON lên Pinata thất bại"
        );
      }

      const metadataCid = metaJson.IpfsHash;
      return { fileCid, metadataCid };
    } finally {
      setIpfsUploading(false);
    }
  };

  const handleCreateCertificate = async () => {
    setError("");
    setMessage("");
    if (!selectedStudent) {
      setError("Vui lòng tìm và chọn sinh viên trước khi cấp bằng.");
      return;
    }
    if (!type || !date) {
      setError("Vui lòng nhập Loại bằng và Ngày cấp.");
      return;
    }

    try {
      setCreating(true);

      let fileCid = null;
      let metadataCid = null;
      if (nftFile) {
        const res = await uploadNftToPinata(type);
        fileCid = res.fileCid;
        metadataCid = res.metadataCid;
      }

      await api.post("/api/certificates", {
        studentId: selectedStudent._id,
        type,
        date,
        ipfsCid: fileCid || undefined,
        metadataCid: metadataCid || undefined,
      });

      setMessage(
        `Đã cấp bằng cho ${selectedStudent.fullName} (${selectedStudent.code}).`
      );
      setType("");
      setDate("");
      await fetchCertificates(selectedStudent._id);
    } catch (err) {
      console.error("Lỗi khi tạo certificate:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Không thể tạo bằng cấp. Vui lòng thử lại."
      );
    } finally {
      setCreating(false);
    }
  };

  const handleGraduate = async () => {
    setError("");
    setMessage("");
    if (!selectedStudent) {
      setError("Vui lòng tìm và chọn sinh viên trước.");
      return;
    }
    try {
      setGraduating(true);

      let fileCid = null;
      let metadataCid = null;
      if (nftFile) {
        const res = await uploadNftToPinata("Bằng tốt nghiệp");
        fileCid = res.fileCid;
        metadataCid = res.metadataCid;
      }

      await api.post("/api/certificates/graduate", {
        studentId: selectedStudent._id,
        date: date || undefined,
        ipfsCid: fileCid || undefined,
        metadataCid: metadataCid || undefined,
      });

      setMessage(
        `Đã xác nhận tốt nghiệp & cấp Bằng tốt nghiệp cho ${selectedStudent.fullName} (${selectedStudent.code}).`
      );
      await fetchCertificates(selectedStudent._id);
    } catch (err) {
      console.error("Lỗi khi xác nhận tốt nghiệp:", err);
      setError(
        err.response?.data?.message ||
          err.message ||
          "Không thể xác nhận tốt nghiệp. Vui lòng thử lại."
      );
    } finally {
      setGraduating(false);
    }
  };

  const shortHash = (h) =>
    typeof h === "string" && h.length > 14
      ? h.slice(0, 8) + "..." + h.slice(-4)
      : h;

  return (
    <div>
      <h2 className="page-title">Quản lý Bằng cấp & Chứng chỉ</h2>

      <section className="panel">
        <div className="panel-header">
          <h3 className="panel-title">Cấp bằng & chứng chỉ</h3>
          <p className="muted">
            
          </p>
        </div>

        {/* Tìm sinh viên */}
        <div className="form-group cert-search-group">
          <label>Tìm sinh viên theo Mã SV</label>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              className="input"
              placeholder="Nhập mã SV, ví dụ: 23021607"
              value={searchCode}
              onChange={(e) => setSearchCode(e.target.value)}
            />
            <button
              className="btn-primary"
              type="button"
              onClick={handleSearchStudent}
            >
              Tìm
            </button>
          </div>
        </div>

        {/* Thông tin sinh viên đang chọn */}
        {selectedStudent && (
          <div className="card cert-student-card">
            <div className="avatar-lg">
              {selectedStudent.fullName
                ?.split(" ")
                .slice(-2)
                .map((s) => s[0])
                .join("")
                .toUpperCase() || "SV"}
            </div>
            <div className="cert-student-info">
              <div className="cert-student-name">
                {selectedStudent.fullName}
              </div>
              <div className="muted">Mã SV: {selectedStudent.code}</div>
              <div className="cert-student-wallet">
                <Hash size={14} color="#9ca3af" />
                <code className="chip mono">
                  {selectedStudent.wallet || "Chưa được gán ví blockchain"}
                </code>
              </div>
            </div>
          </div>
        )}

        <div className="cert-center-wrapper">
          <div>
            <div className="form-group">
              <label>Loại bằng / chứng chỉ</label>
              <input
                className="input"
                list="cert-templates"
                placeholder="Chứng chỉ Lập trình Smart Contract (Solidity)..."
                value={type}
                onChange={(e) => setType(e.target.value)}
                disabled={!selectedStudent}
              />
              <datalist id="cert-templates">
                {CERT_TEMPLATES.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>

            <div className="form-group">
              <label>Ngày cấp</label>
              <input
                type="date"
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={!selectedStudent}
              />
            </div>

            {/* Chọn file NFT */}
            <div className="form-group">
              <label>File văn bằng (NFT, tuỳ chọn)</label>
              <div className="file-input-wrap">
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={(e) => setNftFile(e.target.files[0] || null)}
                  disabled={!selectedStudent}
                />
              </div>
              <p className="muted" style={{ marginTop: 4, fontSize: 12 }}>
                File này sẽ được upload lên IPFS qua Pinata. 
              </p>
            </div>

            <div className="cert-actions-wrapper">
              <button
                className="btn-primary"
                type="button"
                onClick={handleCreateCertificate}
                disabled={creating || !selectedStudent || ipfsUploading}
              >
                {creating || ipfsUploading
                  ? "Đang tạo & upload IPFS..."
                  : "Tạo bằng / chứng chỉ"}
              </button>
              <button
                className="btn-primary btn-graduate"
                type="button"
                onClick={handleGraduate}
                disabled={graduating || !selectedStudent || ipfsUploading}
              >
                {graduating || ipfsUploading
                  ? "Đang xác nhận..."
                  : "Xác nhận tốt nghiệp & cấp Bằng tốt nghiệp"}
              </button>
            </div>
          </div>


        </div>

        {error && <p className="error cert-feedback-msg">{error}</p>}
        {message && <p className="note cert-feedback-msg">{message}</p>}
      </section>

      {/* Danh sách bằng đã cấp */}
      <section className="panel">
        <h3 className="panel-title">Bằng cấp đã cấp</h3>
        {selectedStudent && (
          <p className="muted cert-list-student-info">
            Sinh viên:{" "}
            <strong>
              {selectedStudent.fullName} ({selectedStudent.code})
            </strong>
          </p>
        )}

        {loading && <p className="muted">Đang tải...</p>}

        <div className="cert-center-wrapper">
          {selectedStudent ? (
            certs.length > 0 ? (
              certs.map((c) => (
                <div className="card" key={c._id}>
                  <div className="cert-item-header">
                    <div>
                      <div className="cert-item-details">{c.type}</div>
                      <div className="cert-item-date">
                        Ngày cấp:{" "}
                        {(c.date
                          ? new Date(c.date)
                          : new Date(c.createdAt)
                        ).toLocaleDateString("vi-VN")}
                      </div>
                    </div>
                    <span className="badge green">Đã cấp</span>
                  </div>

                  <div className="cert-item-nft-row">
                    <span>Mã NFT nội bộ</span>
                    <code className="mono cert-item-nft-code">
                      {c.nftCode || c._id}
                    </code>
                  </div>

                  {c.nftTokenId && (
                    <div className="cert-item-ipfs-row">
                      <span>ERC-721 Token ID</span>
                      <code className="mono">#{c.nftTokenId}</code>
                    </div>
                  )}

                  {c.txHash && (
                    <div className="cert-item-ipfs-row">
                      <span>Tx Hash</span>
                      <a
                        href={`https://sepolia.etherscan.io/tx/${c.txHash}`}
                        target="_blank"
                        rel="noreferrer"
                        className="chip mono"
                        style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
                      >
                        {shortHash(c.txHash)} <ExternalLink size={12} />
                      </a>
                    </div>
                  )}

                  {c.ipfsCid && (
                    <div className="cert-item-ipfs-row">
                      <span>IPFS CID</span>
                      <code className="mono">{shortHash(c.ipfsCid)}</code>
                    </div>
                  )}
                  {c.metadataCid && (
                    <div className="cert-item-ipfs-row">
                      <span>Metadata CID</span>
                      <code className="mono">{shortHash(c.metadataCid)}</code>
                    </div>
                  )}

                  <div className="cert-item-actions">
                    <button
                      className="btn-primary btn-qr"
                      onClick={() => toggleQrCodeVisibility(c._id)}
                    >
                      <QrCode size={16} /> QR Code
                    </button>
                    {c.ipfsCid ? (
                      <a
                        className="btn-primary"
                        href={`https://gateway.pinata.cloud/ipfs/${c.ipfsCid}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ textDecoration: "none" }}
                      >
                        <Upload size={16} style={{ marginRight: 4 }} />
                        Xem bằng cấp IPFS
                      </a>
                    ) : (
                      <button
                        type="button"
                        className="btn-primary"
                        disabled
                        title="Chứng chỉ này chưa đính kèm file IPFS"
                        style={{ opacity: 0.55, cursor: "not-allowed" }}
                      >
                        Chưa có file IPFS
                      </button>
                    )}
                  </div>

                  {visibleQrCertId === c._id && (
                    <div className="cert-qr-details">
                      {c.txHash && (
                        <div className="cert-hash-row">
                          <Hash size={14} />
                          <code className="chip mono">{c.txHash}</code>
                        </div>
                      )}
                      {(c.txHash || c.ipfsCid) && (
                        <div className="cert-qr-row">
                          <img
                            className="cert-qr-img"
                            alt="QR verify"
                            src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(
                              `${window.location.origin}/verify?hash=${encodeURIComponent(
                                c.txHash || c.ipfsCid
                              )}`
                            )}`}
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            ) : (
              !loading && (
                <p className="muted">
                  Chưa có bằng cấp nào được cấp cho sinh viên này.
                </p>
              )
            )
          ) : (
            <p className="muted">
              Vui lòng tìm sinh viên theo mã SV để xem danh sách bằng đã cấp.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
