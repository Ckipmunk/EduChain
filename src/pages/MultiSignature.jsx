import React, { useState, useEffect } from "react";
import "../styles/student.css";
import "../styles/multisig.css";
import { Plus, X, Send, Check, AlertCircle, ShieldCheck } from "lucide-react";

import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

const MultiSignature = () => {
  const [signers, setSigners] = useState([]);
  const [signersMeta, setSignersMeta] = useState([]);
  const [activeSigner, setActiveSigner] = useState("");
  const [requiredSignatures, setRequiredSignatures] = useState(2);
  const [newSigner, setNewSigner] = useState("");
  const [newSignerLabel, setNewSignerLabel] = useState("");
  const [transactions, setTransactions] = useState([]);
  const [selectedTxId, setSelectedTxId] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createFormData, setCreateFormData] = useState({
    description: "",
    txType: "record",
    details: "",
  });

  useEffect(() => {
    fetchSigners();
    fetchTransactions();
  }, []);

  const fetchSigners = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/multisig/signers`);
      const data = await response.json();
      if (response.ok) {
        const list = data.signers || [];
        const meta = data.signersMeta || list.map((addr, idx) => ({ address: addr, label: `Thành viên #${idx + 1}` }));
        setSigners(list);
        setSignersMeta(meta);
        setRequiredSignatures(data.requiredSignatures || 2);
        if (!activeSigner && list.length > 0) {
          setActiveSigner(list[0]);
        }
      }
    } catch (err) {
      console.error("Lỗi tải danh sách ký:", err);
    }
  };

  const fetchTransactions = async () => {
    try {
      const response = await fetch(`${API_BASE}/api/multisig/transactions`);
      const data = await response.json();
      if (response.ok) {
        setTransactions(data.transactions || []);
      }
    } catch (err) {
      console.error("Lỗi tải giao dịch:", err);
    }
  };

  const addSigner = async () => {
    if (!newSigner.trim()) {
      setError("Vui lòng nhập địa chỉ ví EVM (0x...)");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await fetch(`${API_BASE}/api/multisig/add-signer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signerAddress: newSigner.trim(),
          label: newSignerLabel.trim() || undefined,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || "Lỗi thêm người ký");

      setNewSigner("");
      setNewSignerLabel("");
      setSuccessMsg("Thêm thành viên Hội đồng ký thành công");
      await fetchSigners();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra khi thêm người ký");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTransaction = async () => {
    if (!createFormData.description.trim()) {
      setError("Vui lòng nhập mô tả giao dịch");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `${API_BASE}/api/multisig/create-transaction`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            description: createFormData.description,
            data: {
              type: createFormData.txType,
              details: createFormData.details,
            },
          }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || "Lỗi tạo giao dịch");

      setSuccessMsg("✅ Đề xuất giao dịch Multi-Sig đã được tạo!");
      setCreateFormData({ description: "", txType: "record", details: "" });
      setShowCreateModal(false);
      await fetchTransactions();
      if (data.txId) setSelectedTxId(data.txId);
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra khi tạo giao dịch");
    } finally {
      setLoading(false);
    }
  };

  const signTransaction = async (txId) => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `${API_BASE}/api/multisig/sign-transaction/${txId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ signer: activeSigner || signers[0] }),
        }
      );

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || data.error || "Lỗi ký giao dịch");

      setSuccessMsg("Đã ký xác nhận giao dịch bằng chữ ký EVM!");
      await fetchTransactions();
      setTimeout(() => setSuccessMsg(""), 3000);
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra khi ký giao dịch");
    } finally {
      setLoading(false);
    }
  };

  const executeTransaction = async (txId) => {
    if (!window.confirm("Xác nhận thực thi giao dịch đã đủ chữ ký phê duyệt?")) return;

    setLoading(true);
    setError("");
    try {
      const response = await fetch(
        `${API_BASE}/api/multisig/execute-transaction/${txId}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }
      );

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.message || data.error || "Lỗi thực thi giao dịch");
      }

      setSuccessMsg("🚀 Thực thi giao dịch Multi-Sig thành công!");
      await fetchTransactions();
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err) {
      setError(err.message || "Có lỗi xảy ra khi thực thi giao dịch");
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "pending":
        return "status-pending";
      case "approved":
        return "status-approved";
      case "executed":
        return "status-executed";
      case "cancelled":
        return "status-cancelled";
      default:
        return "";
    }
  };

  const getStatusText = (status) => {
    const statusMap = {
      pending: "Chờ ký",
      approved: "Đã đủ chữ ký (Sẵn sàng thực thi)",
      executed: "Đã thực thi",
      cancelled: "Đã hủy",
    };
    return statusMap[status] || status;
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case "pending":
        return "⏳";
      case "approved":
        return "✅";
      case "executed":
        return "🚀";
      case "cancelled":
        return "❌";
      default:
        return "📋";
    }
  };

  const shortAddr = (addr) =>
    addr && addr.length > 18
      ? `${addr.substring(0, 10)}...${addr.substring(addr.length - 8)}`
      : addr;

  return (
    <div className="app">
      <Sidebar />

      <main className="main">
        <Topbar />

        <div className="container">
          <div className="multisig-container">
            <div className="multisig-header">
              <h1>🔗 Multi-Signature Governance ({requiredSignatures}-of-{signers.length})</h1>
              <p>
                Cơ chế đồng thuận đa chữ ký (MultiSigEduChain.sol) trước khi ghi học bạ hoặc phát hành văn bằng NFT
              </p>
            </div>

            <div className="multisig-content">
              {error && (
                <div className="alert alert-error">
                  <AlertCircle size={20} />
                  {error}
                </div>
              )}
              {successMsg && (
                <div className="alert alert-success">
                  <Check size={20} />
                  {successMsg}
                </div>
              )}

              <div className="multisig-grid">
                {/* Signers Section */}
                <div className="multisig-section signers-section">
                  <div className="section-header">
                    <h2>👥 Hội đồng Ký ({signersMeta.length})</h2>
                    <p className="section-subtitle">
                      Ngưỡng phê duyệt: {requiredSignatures}/{signersMeta.length} chữ ký
                    </p>
                  </div>

                  <div className="signers-list">
                    {signersMeta.length > 0 ? (
                      signersMeta.map((signer, idx) => (
                        <div
                          key={signer.address}
                          className="signer-item"
                          style={{
                            borderColor:
                              activeSigner === signer.address ? "#2a5298" : undefined,
                            background:
                              activeSigner === signer.address ? "#eef2ff" : undefined,
                            cursor: "pointer",
                          }}
                          onClick={() => setActiveSigner(signer.address)}
                          title="Nhấn để chọn người ký này"
                        >
                          <div className="signer-avatar">{idx + 1}</div>
                          <div className="signer-info">
                            <div style={{ fontWeight: 700, fontSize: 13, color: "#1e3c72" }}>
                              {signer.label}
                            </div>
                            <div className="signer-address">
                              {shortAddr(signer.address)}
                            </div>
                            <small>
                              {activeSigner === signer.address
                                ? "● Đang chọn để ký"
                                : `Thành viên #${idx + 1}`}
                            </small>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="empty-message">Chưa có người ký</p>
                    )}
                  </div>

                  <div className="add-signer-form" style={{ flexDirection: "column", gap: 8 }}>
                    <input
                      type="text"
                      value={newSignerLabel}
                      onChange={(e) => setNewSignerLabel(e.target.value)}
                      placeholder="Vai trò (vd: Phó Khoa CNTT)"
                      className="input-field"
                    />
                    <div style={{ display: "flex", gap: 8 }}>
                      <input
                        type="text"
                        value={newSigner}
                        onChange={(e) => setNewSigner(e.target.value)}
                        placeholder="Địa chỉ ví EVM (0x...)"
                        className="input-field"
                      />
                      <button
                        className="btn btn-primary"
                        onClick={addSigner}
                        disabled={loading}
                      >
                        <Plus size={18} /> Thêm
                      </button>
                    </div>
                  </div>
                </div>

                {/* Transactions Section */}
                <div className="multisig-section transactions-section">
                  <div className="section-header">
                    <div>
                      <h2>📋 Đề xuất Giao dịch ({transactions.length})</h2>
                      <div style={{ marginTop: 8, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                        <ShieldCheck size={16} color="#2a5298" />
                        <span style={{ fontSize: 13, fontWeight: 600 }}>Ký với tư cách:</span>
                        <select
                          value={activeSigner}
                          onChange={(e) => setActiveSigner(e.target.value)}
                          style={{
                            padding: "6px 10px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            fontSize: 13,
                          }}
                        >
                          {signersMeta.map((s) => (
                            <option key={s.address} value={s.address}>
                              {s.label} ({shortAddr(s.address)})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <button
                      className="btn btn-success btn-lg"
                      onClick={() => setShowCreateModal(true)}
                      disabled={loading || signers.length === 0}
                    >
                      <Plus size={20} /> Tạo Đề Xuất
                    </button>
                  </div>

                  <div className="transactions-list">
                    {transactions.length > 0 ? (
                      transactions.map((tx) => (
                        <div
                          key={tx.id}
                          className={`transaction-item ${getStatusColor(tx.status)}`}
                          onClick={() =>
                            setSelectedTxId(selectedTxId === tx.id ? null : tx.id)
                          }
                        >
                          <div className="tx-header">
                            <div className="tx-title">
                              <span className="tx-icon">{getStatusIcon(tx.status)}</span>
                              {tx.description}
                            </div>
                            <span className="tx-status">{getStatusText(tx.status)}</span>
                          </div>
                          <div className="tx-info">
                            <small>
                              ID: {tx.id} • Loại: {tx.data?.type || "custom"}
                            </small>
                            <small className="tx-sigs">
                              Chữ ký: {tx.signatures?.length || 0}/{requiredSignatures}
                            </small>
                          </div>

                          {selectedTxId === tx.id && (
                            <div className="tx-details">
                              {tx.data?.details && (
                                <p style={{ margin: "0 0 10px 0", fontSize: 13, color: "#334155" }}>
                                  <strong>Chi tiết:</strong> {tx.data.details}
                                </p>
                              )}

                              {tx.payloadHash && (
                                <p style={{ margin: "0 0 10px 0", fontSize: 12 }}>
                                  <strong>Payload Hash:</strong>{" "}
                                  <code className="chip mono">{shortAddr(tx.payloadHash)}</code>
                                </p>
                              )}

                              {tx.executionTxHash && (
                                <p style={{ margin: "0 0 10px 0", fontSize: 12, color: "#15803d" }}>
                                  <strong>Execution TxHash:</strong>{" "}
                                  <code className="chip mono">{shortAddr(tx.executionTxHash)}</code>
                                </p>
                              )}

                              <div className="tx-signatures">
                                <strong>📝 Danh sách chữ ký đã xác nhận:</strong>
                                {tx.signatures && tx.signatures.length > 0 ? (
                                  <ul className="signatures-list">
                                    {tx.signatures.map((sig, idx) => (
                                      <li key={idx} className="signature-item">
                                        <Check size={16} className="sig-icon" />
                                        <span>
                                          {sig.label ? `${sig.label} — ` : ""}
                                          {shortAddr(sig.signer)}
                                        </span>
                                        <small>
                                          {new Date(sig.signedAt).toLocaleString("vi-VN")}
                                        </small>
                                      </li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-muted">
                                    Chưa có chữ ký. Chọn người ký ở trên và bấm Ký.
                                  </p>
                                )}
                              </div>

                              <div className="tx-actions">
                                {tx.status === "pending" && (
                                  <button
                                    className="btn btn-sm btn-primary"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      signTransaction(tx.id);
                                    }}
                                    disabled={loading}
                                  >
                                    <Send size={16} /> Ký với ví đang chọn
                                  </button>
                                )}
                                {(tx.status === "approved" ||
                                  (tx.status === "pending" &&
                                    (tx.signatures?.length || 0) >= requiredSignatures)) && (
                                  <button
                                    className="btn btn-sm btn-success"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      executeTransaction(tx.id);
                                    }}
                                    disabled={loading}
                                  >
                                    <Check size={16} /> Thực thi On-Chain
                                  </button>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ))
                    ) : (
                      <p className="empty-message">Chưa có giao dịch</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {showCreateModal && (
              <div
                className="modal-overlay"
                onClick={() => setShowCreateModal(false)}
              >
                <div
                  className="modal-dialog"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="modal-header">
                    <h2>📋 Tạo Đề Xuất Multi-Sig</h2>
                    <button
                      className="modal-close"
                      onClick={() => setShowCreateModal(false)}
                    >
                      <X size={24} />
                    </button>
                  </div>

                  <div className="modal-content">
                    <div className="form-group">
                      <label>Loại giao dịch *</label>
                      <select
                        value={createFormData.txType}
                        onChange={(e) =>
                          setCreateFormData({
                            ...createFormData,
                            txType: e.target.value,
                          })
                        }
                        className="form-control"
                      >
                        <option value="record">Phê duyệt Ghi điểm Học bạ</option>
                        <option value="certificate">Phê duyệt Phát hành Bằng NFT</option>
                        <option value="custom">Quản trị Smart Contract</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Mô tả đề xuất *</label>
                      <input
                        type="text"
                        value={createFormData.description}
                        onChange={(e) =>
                          setCreateFormData({
                            ...createFormData,
                            description: e.target.value,
                          })
                        }
                        placeholder="Ví dụ: Phê duyệt điểm môn Công nghệ Blockchain cho SV 24021452"
                        className="form-control"
                      />
                    </div>

                    <div className="form-group">
                      <label>Chi tiết tham số</label>
                      <textarea
                        value={createFormData.details}
                        onChange={(e) =>
                          setCreateFormData({
                            ...createFormData,
                            details: e.target.value,
                          })
                        }
                        placeholder="Nhập thông tin chi tiết (Mã SV, môn học, điểm hoặc metadata NFT...)"
                        className="form-control"
                        rows={4}
                      />
                    </div>

                    <div className="info-box">
                      <p>
                        <strong>ℹ️ Quy trình đồng thuận:</strong>
                      </p>
                      <ul>
                        <li>
                          Giao dịch cần tối thiểu <strong>{requiredSignatures}/{signersMeta.length}</strong> chữ ký từ Hội đồng
                        </li>
                        <li>
                          Sau khi đạt ngưỡng <code>approved</code>, có thể nhấn <strong>Thực thi On-Chain</strong>
                        </li>
                      </ul>
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button
                      className="btn btn-outline"
                      onClick={() => setShowCreateModal(false)}
                    >
                      Hủy
                    </button>
                    <button
                      className="btn btn-primary btn-lg"
                      onClick={handleCreateTransaction}
                      disabled={loading || !createFormData.description.trim()}
                    >
                      {loading ? "⏳ Đang tạo..." : "✓ Tạo Đề Xuất"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

export default MultiSignature;
