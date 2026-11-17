import "dotenv/config.js";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "./src/lib/db.js";
import User from "./src/models/User.js";
import Student from "./src/models/Student.js";
import Record from "./src/models/Record.js";
import Certificate from "./src/models/Certificate.js";

await connectDB();

async function main() {
  try {
    const passAdmin = await bcrypt.hash("Secret1", 10);

    await User.updateOne(
      { email: "admin@blockchain.edu.vn" },
      {
        $setOnInsert: {
          email: "admin@blockchain.edu.vn",
          name: "Giảng viên Bộ môn Blockchain",
          password: passAdmin,
        },
      },
      { upsert: true }
    );
    console.log("✓ Admin user admin@blockchain.edu.vn created");

    await User.updateOne(
      { email: "sofia@devias.io" },
      {
        $setOnInsert: {
          email: "sofia@devias.io",
          name: "Quản trị viên EduChain",
          password: passAdmin,
        },
      },
      { upsert: true }
    );
    console.log("✓ Admin user sofia@devias.io created");

    const passStudent = await bcrypt.hash("24021452", 10);
    // Replace legacy demo student user if present
    await User.deleteOne({ email: "23021602@vnu.edu.vn" });
    await User.updateOne(
      { email: "24021452@vnu.edu.vn" },
      {
        $set: {
          email: "24021452@vnu.edu.vn",
          name: "Phạm Khánh Duy",
          password: passStudent,
        },
      },
      { upsert: true }
    );
    console.log("✓ Student user 24021452@vnu.edu.vn created");

    const student = await Student.findOneAndUpdate(
      { code: { $in: ["24021452", "23021602"] } },
      {
        $set: {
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
    console.log("✓ Student record created");

    const sampleRecords = [
      {
        studentId: student._id,
        subject: "Công nghệ Blockchain & Ứng dụng",
        grade: 9.5,
        semester: "HK1 2025-2026",
        txHash: "0xa3f12bc78900112233445566778899aabbccddeeff0011223344556677889901",
      },
      {
        studentId: student._id,
        subject: "Hợp đồng thông minh (Solidity)",
        grade: 9.0,
        semester: "HK1 2025-2026",
        txHash: "0x7b2457d4f100112233445566778899aabbccddeeff0011223344556677889902",
      },
      {
        studentId: student._id,
        subject: "Mật mã học & Zero-Knowledge Proof",
        grade: 8.8,
        semester: "HK2 2025-2026",
        txHash: "0x9c4e18a2b300112233445566778899aabbccddeeff0011223344556677889903",
      },
    ];

    for (const rec of sampleRecords) {
      await Record.create(rec).catch(() => {});
    }
    console.log("✓ Blockchain academic records created");

    await Certificate.create({
      studentId: student._id,
      type: "Chứng chỉ Lập trình Smart Contract (Solidity)",
      date: new Date("2026-06-15"),
      nftCode: "#NFT-101",
      txHash: "0xd5e911f02400112233445566778899aabbccddeeff0011223344556677889904",
      nftContract: process.env.EDU_NFT_CONTRACT || "0x35104ca0B85E09DACc6344C6efcEbc38d0d0581F",
      nftTokenId: "1",
    }).catch(() => {});
    console.log("✓ Sample NFT certificate created");

    console.log("\n✅ Seed completed successfully!\n");
    console.log("Test credentials:");
    console.log("  Giảng viên/Admin: admin@blockchain.edu.vn / Secret1 (hoặc sofia@devias.io / Secret1)");
    console.log("  Sinh viên: 24021452@vnu.edu.vn / 24021452");

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("Seed error:", err);
    await mongoose.disconnect();
    process.exit(1);
  }
}

main();
