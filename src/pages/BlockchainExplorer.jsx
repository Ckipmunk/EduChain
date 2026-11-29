import React, { useEffect, useState } from "react";
import {
  Blocks,
  FileCode2,
  ExternalLink,
  Search,
  CheckCircle2,
  Award,
  FileText,
  RefreshCw,
} from "lucide-react";
import Sidebar from "../components/Sidebar.jsx";
import Topbar from "../components/Topbar.jsx";
import api from "../lib/api.js";

export default function BlockchainExplorer() {
  const [status, setStatus] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = async (searchText = "") => {
    try {
      setLoading(true);
      setError("");
      const [statusRes, txRes] = await Promise.all([
        api.get("/api/blockchain/status"),
        api.get("/api/blockchain/transactions", {
          params: searchText ? { q: searchText } : undefined,
        }),
      ]);
      setStatus(statusRes.data);
      setTransactions(txRes.data?.transactions || []);
    } catch (err) {
      console.error("BlockchainExplorer load error:", err);
      setError(
        err.response?.data?.message ||
          "Không tải được dữ liệu Blockchain. Hãy kiểm tra backend."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    loadData(query.trim());
  };

  const shortHex = (val) =>
    typeof val === "string" && val.length > 16
      ? `${val.slice(0, 10)}...${val.slice(-6)}`
      : val;

  const network = status?.network || {};
  const stats = status?.stats || {};
  const contracts = status?.contracts || [];

  return (
    <div className="app">
      <Sidebar />
      <main className="main">
        <Topbar />
        <div className="container">
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 12,
              marginBottom: 16,
              flexWrap: "wrap",
            }}
          >
            <div>
              <h2 className="page-title" style={{ marginBottom: 4 }}>
                Smart Contract &amp; On-Chain Ledger
              </h2>
              <p className="muted" style={{ margin: 0 }}>
                Kiến trúc DApp Bộ môn Công nghệ Blockchain • Sepolia Testnet, ERC-721 NFT, IPFS, ZKP &amp; Multi-Sig
              </p>
            </div>
            <button
              type="button"
              className="btn-primary"
              style={{ width: "auto", padding: "10px 16px" }}
              onClick={() => loadData(query.trim())}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Làm mới
            </button>
          </div>

          {error && (
            <div className="note" style={{ color: "#b91c1c", marginBottom: 16 }}>
              {error}
            </div>
          )}

          {/* Network & On-Chain Stats */}
          <div className="grid-3" style={{ marginBottom: 18 }}>
            <div className="card stat">
              <div className="icon-ghost icon-indigo">
                <Blocks />
              </div>
              <div>
                <div className="value" style={{ fontSize: 18 }}>
                  {network.name || "Sepolia Testnet"}
                </div>
                <div className="label" style={{ fontSize: 13 }}>
                  Chain ID: {network.chainId || 11155111} •{" "}
                  {network.rpcConnected ? (
                    <span style={{ color: "#16a34a", fontWeight: 600 }}>
                      RPC Block #{network.blockNumber}
                    </span>
                  ) : (
                    <span style={{ color: "#d97706", fontWeight: 600 }}>
                      DB Synced Mode
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="card stat">
              <div className="icon-ghost icon-green">
                <FileText />
              </div>
              <div>
                <div className="value">
                  {stats.onChainRecords ?? stats.records ?? 0}
                </div>
                <div className="label">
                  Bản ghi điểm On-Chain
                  {stats.onChainRecords != null ? " (Contract)" : " (Synced)"}
                </div>
              </div>
            </div>

            <div className="card stat">
              <div className="icon-ghost icon-purple">
                <Award />
              </div>
              <div>
                <div className="value">
                  {stats.onChainCertificates ?? stats.certificates ?? 0}
                </div>
                <div className="label">
                  Văn bằng ERC-721 NFT • {stats.verifications ?? 0} lượt Verify
                </div>
              </div>
            </div>
          </div>

          {/* Architecture Overview */}
          <section className="panel">
            <h3 className="panel-title">Kiến trúc Smart Contracts (Solidity ^0.8.20)</h3>
            <div className="grid-2">
              {contracts.map((c) => (
                <div
                  key={c.name}
                  className="card"
                  style={{ background: "#f8fafc", boxShadow: "none" }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      marginBottom: 8,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <FileCode2 size={18} color="#4f46e5" />
                      <strong>{c.name}.sol</strong>
                    </div>
                    <span className="badge green">{c.standard}</span>
                  </div>
                  <p className="muted" style={{ fontSize: 13, margin: "0 0 10px 0" }}>
                    {c.purpose}
                  </p>
                  {c.address ? (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 8,
                        flexWrap: "wrap",
                      }}
                    >
                      <code className="chip mono">{shortHex(c.address)}</code>
                      <a
                        href={`https://sepolia.etherscan.io/address/${c.address}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 4,
                          fontSize: 12,
                          color: "#4f46e5",
                          fontWeight: 600,
                          textDecoration: "none",
                        }}
                      >
                        Sepolia Etherscan <ExternalLink size={13} />
                      </a>
                    </div>
                  ) : (
                    <span className="muted" style={{ fontSize: 12 }}>
                      Contract triển khai độc lập (Hardhat / Off-chain service)
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* On-Chain Transaction Ledger */}
          <section className="panel">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
                marginBottom: 14,
              }}
            >
              <h3 className="panel-title" style={{ margin: 0 }}>
                Sổ cái Giao dịch Học bạ &amp; Văn bằng (On-Chain Ledger)
              </h3>
              <form
                onSubmit={handleSearch}
                style={{ display: "flex", gap: 8, minWidth: 280 }}
              >
                <input
                  className="input"
                  style={{ padding: "8px 12px" }}
                  placeholder="Tìm txHash, IPFS CID, Mã SV..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                <button
                  type="submit"
                  className="btn-primary"
                  style={{ width: "auto", padding: "8px 14px" }}
                >
                  <Search size={16} />
                </button>
              </form>
            </div>

            {loading ? (
              <p className="muted">Đang tải sổ cái giao dịch...</p>
            ) : transactions.length === 0 ? (
              <p className="muted">Chưa có giao dịch nào khớp bộ lọc.</p>
            ) : (
              <div className="list">
                {transactions.map((tx) => (
                  <div className="item item-hover" key={`${tx.kind}-${tx.id}`}>
                    <div className="item-left">
                      <div
                        className={`icon-ghost ${
                          tx.kind === "certificate" ? "icon-purple" : "icon-indigo"
                        }`}
                      >
                        {tx.kind === "certificate" ? <Award /> : <FileText />}
                      </div>
                      <div>
                        <div className="item-title">
                          {tx.title}{" "}
                          <span
                            className="chip mono"
                            style={{ marginLeft: 6, fontSize: 11 }}
                          >
                            {tx.method}
                          </span>
                        </div>
                        <div className="item-sub" style={{ fontSize: 13 }}>
                          {tx.studentName} ({tx.studentCode}) • {tx.detail}
                        </div>
                        <div
                          className="item-sub"
                          style={{
                            fontSize: 12,
                            marginTop: 4,
                            display: "flex",
                            gap: 8,
                            flexWrap: "wrap",
                            alignItems: "center",
                          }}
                        >
                          {tx.txHash && (
                            <code className="chip mono">
                              Tx: {shortHex(tx.txHash)}
                            </code>
                          )}
                          {tx.ipfsCid && (
                            <code className="chip mono">
                              IPFS: {shortHex(tx.ipfsCid)}
                            </code>
                          )}
                          <span>
                            {tx.createdAt
                              ? new Date(tx.createdAt).toLocaleString("vi-VN")
                              : ""}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="item-right">
                      <span className="ok">
                        <CheckCircle2 size={15} /> Đã ghi nhận
                      </span>
                      {tx.txHash && (
                        <a
                          href={`https://sepolia.etherscan.io/tx/${tx.txHash}`}
                          target="_blank"
                          rel="noreferrer"
                          className="icon-btn"
                          title="Xem trên Sepolia Etherscan"
                        >
                          <ExternalLink size={16} color="#4f46e5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
