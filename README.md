# EduChain — Hệ thống Quản lý Học bạ & Văn bằng Blockchain
**Đồ án Bộ môn Công nghệ Blockchain**

Hệ thống quản lý hồ sơ sinh viên, điểm học phần và cấp phát văn bằng/chứng chỉ minh bạch trên nền tảng Ethereum (Sepolia Testnet), kết hợp lưu trữ phi tập trung IPFS (Pinata), xác thực Zero-Knowledge Proof (ZKP) và quản trị đa chữ ký (Multi-Signature).

## Kiến trúc Công nghệ Blockchain

- **Smart Contracts (Solidity ^0.8.20 / Hardhat)**:
  - `EduChain.sol`: Ghi nhận học bạ on-chain (`addRecord`) và phát hành chứng chỉ (`issueCertificate`).
  - `EduDegreeNFT.sol`: Mint văn bằng tốt nghiệp theo chuẩn **ERC-721 URIStorage**, gắn metadata trên IPFS.
  - `MultiSigEduChain.sol`: Cơ chế đồng thuận đa chữ ký M-of-N (Hội đồng khoa / Giảng viên / Phòng Đào tạo).
  - `ZKProofEduChain.sol`: Xác minh điều kiện học tập bằng Commitment Hash (`keccak256`) không lộ dữ liệu nhạy cảm.
- **Lưu trữ phi tập trung**: IPFS qua Pinata Gateway (`ipfs://CID`).
- **Frontend**: React + Vite + Ethers.js v6 + MetaMask + QR Scanner (`html5-qrcode`).
- **Backend**: Node.js + Express + MongoDB + Ethers.js v6.

## Tài khoản Demo (sau khi chạy Seed)

- **Giảng viên / Admin (Bộ môn Blockchain)**:
  - Email: `admin@blockchain.edu.vn` (hoặc `sofia@devias.io`)
  - Mật khẩu: `Secret1`
- **Sinh viên**:
  - Email: `24021452@vnu.edu.vn`
  - Mật khẩu: `24021452`

## Hướng dẫn chạy Local

1. Tạo file `.env` từ `.env.example` tại thư mục gốc, `backend/`, và `backend/blockchain/`.
2. Chạy Backend & Seed dữ liệu:
```bash
cd backend
npm install
node seed.js
npm run dev
```
3. Chạy Frontend:
```bash
npm install
npm run dev
```
Truy cập: `http://localhost:5173/`

## Chạy bằng Docker Compose

```bash
docker compose up --build
```
