import "dotenv/config.js";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../src/lib/db.js";
import User from "../src/models/User.js";
import Student from "../src/models/Student.js";
import Record from "../src/models/Record.js";
import Certificate from "../src/models/Certificate.js";

await connectDB();

async function main() {
  const pass = await bcrypt.hash("Secret1", 10);
  await User.updateOne(
    { email: "admin@blockchain.edu.vn" },
    { $setOnInsert: { email: "admin@blockchain.edu.vn", name: "Giảng viên Bộ môn Blockchain", password: pass } },
    { upsert: true }
  );
  await User.updateOne(
    { email: "sofia@devias.io" },
    { $setOnInsert: { email: "sofia@devias.io", name: "Quản trị viên EduChain", password: pass } },
    { upsert: true }
  );

  const stuPass = await bcrypt.hash("24021452", 10);
  await User.updateOne(
    { email: "24021452@vnu.edu.vn" },
    { $setOnInsert: { email: "24021452@vnu.edu.vn", name: "Phạm Khánh Duy", password: stuPass } },
    { upsert: true }
  );

  const stu = await Student.findOneAndUpdate(
    { code: "24021452" },
    {
      $setOnInsert: {
        fullName: "Phạm Khánh Duy",
        code: "24021452",
        email: "24021452@vnu.edu.vn",
        dob: new Date("2006-01-20"),
        major: "Công nghệ Blockchain",
        wallet: "0x742d35Cc6634C0532925a3b844Bc200e0f7ff11c",
      },
    },
    { new: true, upsert: true }
  );

  const seedRecords = [
    {
      studentId: stu._id,
      subject: "Công nghệ Blockchain & Ứng dụng",
      grade: 9.5,
      semester: "HK1 2025-2026",
      txHash: "0xa3f12bc78900112233445566778899aabbccddeeff0011223344556677889901",
    },
    {
      studentId: stu._id,
      subject: "Hợp đồng thông minh (Solidity)",
      grade: 9.0,
      semester: "HK1 2025-2026",
      txHash: "0x7b2457d4f100112233445566778899aabbccddeeff0011223344556677889902",
    },
    {
      studentId: stu._id,
      subject: "Mật mã học & Zero-Knowledge Proof",
      grade: 8.8,
      semester: "HK2 2025-2026",
      txHash: "0x9c4e18a2b300112233445566778899aabbccddeeff0011223344556677889903",
    },
  ];

  for (const r of seedRecords) {
    await Record.create(r).catch(() => {});
  }

  await Certificate.create({
    studentId: stu._id,
    type: "Chứng chỉ Lập trình Smart Contract (Solidity)",
    date: new Date("2026-06-15"),
    nftCode: "#NFT-101",
    txHash: "0xd5e911f02400112233445566778899aabbccddeeff0011223344556677889904",
    nftContract: process.env.EDU_NFT_CONTRACT || "0x35104ca0B85E09DACc6344C6efcEbc38d0d0581F",
    nftTokenId: "1",
  }).catch(() => {});

  console.log("Seed done (Bộ môn Công nghệ Blockchain)");
  await mongoose.disconnect();
}

main();
