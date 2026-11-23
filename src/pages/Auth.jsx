import React, { useMemo, useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext.jsx";
import { useSearchParams, useNavigate } from "react-router-dom";
import api from "../lib/api.js";
import "../styles/auth.css";

export default function Auth() {
  const [sp, setSp] = useSearchParams();
  const modeFromUrl = useMemo(
    () => (sp.get("mode") === "signup" ? "signup" : "signin"),
    [sp]
  );
  const [mode, setMode] = useState(modeFromUrl);
  useEffect(() => setMode(modeFromUrl), [modeFromUrl]);

  const [chainInfo, setChainInfo] = useState(null);

  useEffect(() => {
    api
      .get("/api/blockchain/status")
      .then((res) => setChainInfo(res.data))
      .catch(() => {});
  }, []);

  const switchMode = (m) => {
    setMode(m);
    setSp({ mode: m }, { replace: true });
  };

  const shortAddr = (addr) =>
    addr && addr.length > 14 ? `${addr.slice(0, 6)}...${addr.slice(-4)}` : addr;

  const net = chainInfo?.network;
  const stats = chainInfo?.stats;
  const contracts = chainInfo?.contracts || [];

  return (
    <div className="auth auth-web3">
      <div className="auth-left">
        <div className="auth-form">
          <div className="auth-head">
            <h1>{mode === "signin" ? "Đăng nhập EduChain" : "Đăng ký tài khoản"}</h1>
            <p className="muted">
              {mode === "signin" ? (
                <>
                  Chưa có tài khoản?{" "}
                  <button
                    className="link-like"
                    onClick={() => switchMode("signup")}
                  >
                    Đăng ký ngay
                  </button>
                </>
              ) : (
                <>
                  Đã có tài khoản?{" "}
                  <button
                    className="link-like"
                    onClick={() => switchMode("signin")}
                  >
                    Đăng nhập
                  </button>
                </>
              )}
            </p>
          </div>

          {mode === "signin" ? (
            <SignInForm />
          ) : (
            <SignUpForm onSuccess={() => switchMode("signin")} />
          )}
        </div>

        <div className="auth-extra">
          <div className="divider">HOẶC</div>

          <div className="enterprise-box">
            <p className="muted" style={{ marginBottom: 8 }}>
              Doanh nghiệp / Nhà tuyển dụng cần xác thực văn bằng On-Chain?
            </p>

            <button
              className="btn-secondary"
              type="button"
              onClick={() => (window.location.href = "/verify")}
            >
              🔍 Cổng Xác thực Văn bằng (Verify)
            </button>
          </div>
        </div>
      </div>

      {/* === Web3-style right panel === */}
      <div className="auth-right">
        <div className="web3-hero">
          <div className="web3-header">
            <div
              style={{
                display: "inline-block",
                fontSize: 12,
                fontWeight: 600,
                padding: "4px 10px",
                borderRadius: 999,
                background: "rgba(40, 208, 122, 0.14)",
                color: "#7ee7b1",
                marginBottom: 10,
              }}
            >
              Đồ án Bộ môn Công nghệ Blockchain
            </div>
            <h2>
              EduChain <span className="accent">Network</span>
            </h2>
            <p className="muted">
              Quản lý học bạ minh bạch, cấp bằng NFT (ERC-721 + IPFS), xác thực
              Zero-Knowledge Proof &amp; phê duyệt Multi-Signature.
            </p>
          </div>

          <div className="cards-row">
            <div className="card glass" style={{ flex: 1 }}>
              <div className="card-title">
                <svg
                  className="icon-chain"
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  aria-hidden
                >
                  <path
                    fill="currentColor"
                    d="M10 13a3 3 0 0 1 0-6h4a3 3 0 0 1 0 6h-4zm-4 0a3 3 0 0 1 0-6h1v2H6a1 1 0 0 0 0 2h1v2H6zM17 7h-1V5h1a1 1 0 0 1 0 2zM7 17h1v2H7a1 1 0 0 1 0-2zm10-2a3 3 0 0 0 0-6h-1v2h1a1 1 0 0 1 0 2h-1v2h1z"
                  />
                </svg>
                <span>Mạng Blockchain</span>
              </div>

              <div className="card-body">
                <div className="stat">
                  <div className="stat-value">
                    ⛓️ {net?.name || "Sepolia Testnet"}
                  </div>
                  <div className="stat-sub muted">
                    Trạng thái:{" "}
                    <strong>
                      {net?.rpcConnected
                        ? `RPC Connected (#${net.blockNumber})`
                        : chainInfo
                        ? "Node API Online"
                        : "Đang kết nối..."}
                    </strong>
                  </div>
                </div>

                <div className="stat" style={{ marginTop: 12 }}>
                  <div className="stat-value">
                    📦 {stats ? `${stats.records} Điểm • ${stats.certificates} NFT` : "ERC-721 + IPFS"}
                  </div>
                  <div className="stat-sub muted">
                    Smart Contracts:{" "}
                    <strong>
                      {contracts[0]?.address
                        ? shortAddr(contracts[0].address)
                        : "EduChain.sol"}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="card glass small">
              <div className="card-title">Phân quyền</div>
              <div className="card-body compact">
                <div className="role">
                  <div className="dot admin" /> Giảng viên / Khoa
                </div>
                <div className="role">
                  <div className="dot student" /> Sinh viên (Ví EVM)
                </div>
                <div className="role">
                  <div className="dot verifier" /> Nhà tuyển dụng
                </div>
              </div>
            </div>
          </div>

          <div className="card glass hero-note">
            <div className="code">
              <span style={{ fontSize: 12, color: "rgba(230,238,248,0.75)" }}>
                EduChain.sol
              </span>
              <span className="mono" style={{ fontSize: 12 }}>
                {contracts[0]?.address
                  ? shortAddr(contracts[0].address)
                  : "0xF0B4...8BB9"}
              </span>
            </div>
            <div className="code" style={{ marginTop: 8 }}>
              <span style={{ fontSize: 12, color: "rgba(230,238,248,0.75)" }}>
                EduDegreeNFT.sol (ERC-721)
              </span>
              <span className="mono" style={{ fontSize: 12 }}>
                {contracts[1]?.address
                  ? shortAddr(contracts[1].address)
                  : "0x3510...581F"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Forms ---------- */
function SignInForm() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("admin@blockchain.edu.vn");
  const [password, setPassword] = useState("Secret1");
  const [error, setError] = useState("");
  const [role, setRole] = useState("admin");

  const fillDemo = (type) => {
    if (type === "admin") {
      setEmail("admin@blockchain.edu.vn");
      setPassword("Secret1");
      setRole("admin");
    } else {
      setEmail("24021452@vnu.edu.vn");
      setPassword("24021452");
      setRole("student");
    }
    setError("");
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email || !password) {
      setError("Vui lòng nhập email và mật khẩu.");
      return;
    }

    try {
      const res = await api.post("/api/auth/login", {
        email,
        password,
      });

      const { token, user } = res.data;
      localStorage.setItem("token", token);
      login({ ...user, role });

      if (role === "student") {
        navigate("/student", { replace: true });
      } else {
        navigate("/profile", { replace: true });
      }
    } catch (err) {
      console.error("Login error:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Đăng nhập thất bại.");
    }
  };

  return (
    <form onSubmit={onSubmit}>
      <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
        <button
          type="button"
          className="chip"
          style={{ cursor: "pointer", flex: 1, padding: "6px 10px" }}
          onClick={() => fillDemo("admin")}
        >
          Demo Giảng viên / Khoa
        </button>
        <button
          type="button"
          className="chip"
          style={{ cursor: "pointer", flex: 1, padding: "6px 10px" }}
          onClick={() => fillDemo("student")}
        >
          Demo Sinh viên
        </button>
      </div>

      <label className="form-group">
        <span>Email đăng nhập</span>
        <input
          className="input"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          type="email"
        />
      </label>

      <label className="form-group">
        <span>Mật khẩu</span>
        <div className="field">
          <input
            className="input"
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button
            className="eye-btn"
            type="button"
            aria-label="Hiện/ẩn mật khẩu"
            onClick={() => setShow((s) => !s)}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12Z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>
      </label>

      <label className="form-group">
        <span>Đăng nhập với vai trò</span>
        <select
          className="input"
          value={role}
          onChange={(e) => setRole(e.target.value)}
        >
          <option value="admin">Admin (Giảng viên / Bộ môn Blockchain)</option>
          <option value="student">Student (Sinh viên)</option>
        </select>
      </label>

      {error && (
        <div className="note hint" style={{ marginTop: 8 }}>
          {error}
        </div>
      )}

      <button className="btn-primary" style={{ marginTop: 14 }} type="submit">
        Đăng nhập
      </button>
    </form>
  );
}

function SignUpForm({ onSuccess }) {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agree, setAgree] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!firstName || !lastName || !email || !password) {
      setError("Vui lòng điền đầy đủ thông tin.");
      return;
    }
    if (!agree) {
      setError("Bạn cần đồng ý điều khoản.");
      return;
    }

    try {
      setLoading(true);
      const name = `${firstName} ${lastName}`.trim();

      await api.post("/api/auth/register", {
        email,
        name,
        password,
      });

      setSuccess("Tạo tài khoản thành công! Hãy đăng nhập.");
      if (onSuccess) onSuccess();
    } catch (err) {
      console.error("Register error:", err.response?.data || err.message);
      setError(err.response?.data?.message || "Đăng ký thất bại.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid-2">
        <label className="form-group">
          <span>Họ</span>
          <input
            className="input"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
          />
        </label>
        <label className="form-group">
          <span>Tên</span>
          <input
            className="input"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
          />
        </label>
      </div>

      <label className="form-group">
        <span>Email</span>
        <input
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>

      <label className="form-group">
        <span>Mật khẩu (tối thiểu 6 ký tự)</span>
        <input
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>

      <label className="check">
        <input
          type="checkbox"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
        />
        <span>Tôi đồng ý với quy định sử dụng hệ thống EduChain</span>
      </label>

      {error && (
        <div className="note hint" style={{ marginTop: 8 }}>
          {error}
        </div>
      )}
      {success && (
        <div className="note" style={{ marginTop: 8 }}>
          {success}
        </div>
      )}

      <button className="btn-primary" disabled={!agree || loading} type="submit">
        {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
      </button>
    </form>
  );
}
