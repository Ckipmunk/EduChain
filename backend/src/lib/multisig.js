import { ethers } from "ethers";

/**
 * Multi-Signature Governance Service (2-of-N approval workflow)
 * Models MultiSigEduChain.sol approval & execution lifecycle.
 */
class MultiSigService {
  constructor() {
    this.signersMeta = [
      {
        address: "0x742d35Cc6634C0532925a3b844Bc200e0f7ff11c",
        label: "Trưởng Bộ môn Công nghệ Blockchain",
      },
      {
        address: "0x8626f6940E2eb28930eFb4CeF49B2d1F2C9C1199",
        label: "Giảng viên Phụ trách Học vụ",
      },
      {
        address: "0xdD2FD4581271e230360230F9337D5c0430Bf44C0",
        label: "Đại diện Phòng Đào tạo",
      },
    ];
    this.requiredSignatures = 2;
    this.transactions = new Map();
    this.transactionCounter = 0;

    // Seed sample proposal so the governance board is ready for demo
    this.createTransaction(
      "Cấp Bằng Kỹ sư Công nghệ Blockchain & Mint NFT cho SV 24021452",
      {
        type: "certificate",
        details: "Sinh viên: Phạm Khánh Duy (24021452) • ERC-721 EduDegreeNFT",
      }
    );
  }

  getSigners() {
    return this.signersMeta.map((s) => s.address);
  }

  getSignersDetailed() {
    return this.signersMeta;
  }

  addSigner(signerAddress, label) {
    if (!signerAddress || !ethers.isAddress(signerAddress)) {
      throw new Error("Địa chỉ ví EVM không hợp lệ (cần dạng 0x... 40 ký tự hex)");
    }
    const normalized = ethers.getAddress(signerAddress);
    if (this.signersMeta.some((s) => s.address.toLowerCase() === normalized.toLowerCase())) {
      throw new Error("Người ký này đã tồn tại trong hội đồng");
    }

    this.signersMeta.push({
      address: normalized,
      label: label?.trim() || `Thành viên Hội đồng #${this.signersMeta.length + 1}`,
    });

    return {
      success: true,
      message: "Thêm người ký thành công",
      signers: this.getSigners(),
      signersMeta: this.signersMeta,
      requiredSignatures: this.requiredSignatures,
    };
  }

  createTransaction(description, data = {}) {
    if (!description || typeof description !== "string") {
      throw new Error("Mô tả giao dịch là bắt buộc");
    }

    const txId = `tx_${++this.transactionCounter}`;
    const payloadHash = ethers.keccak256(
      ethers.toUtf8Bytes(JSON.stringify({ txId, description, data, ts: Date.now() }))
    );

    const transaction = {
      id: txId,
      description,
      data,
      payloadHash,
      signatures: [],
      status: "pending", // pending | approved | executed | cancelled
      createdAt: new Date(),
      createdBy: this.signersMeta[0]?.address || "0x0",
      executedAt: null,
      executionTxHash: null,
    };

    this.transactions.set(txId, transaction);
    return {
      success: true,
      message: "Tạo đề xuất giao dịch thành công",
      txId,
      transaction,
    };
  }

  getTransaction(txId) {
    return this.transactions.get(txId);
  }

  getAllTransactions() {
    return Array.from(this.transactions.values()).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }

  signTransaction(txId, signerAddress, customSignature = null) {
    const transaction = this.transactions.get(txId);
    if (!transaction) {
      throw new Error("Không tìm thấy giao dịch");
    }
    if (transaction.status !== "pending") {
      throw new Error("Giao dịch không ở trạng thái chờ ký");
    }

    const signerMeta = this.signersMeta.find(
      (s) => s.address.toLowerCase() === String(signerAddress).toLowerCase()
    );
    if (!signerMeta) {
      throw new Error("Địa chỉ ví không thuộc danh sách người ký được ủy quyền");
    }

    const alreadySigned = transaction.signatures.some(
      (sig) => sig.signer.toLowerCase() === signerMeta.address.toLowerCase()
    );
    if (alreadySigned) {
      throw new Error("Người ký này đã ký giao dịch rồi");
    }

    const signatureHash =
      customSignature ||
      ethers.keccak256(
        ethers.toUtf8Bytes(`${transaction.payloadHash}:${signerMeta.address}:${Date.now()}`)
      );

    transaction.signatures.push({
      signer: signerMeta.address,
      label: signerMeta.label,
      signedAt: new Date(),
      signature: signatureHash,
    });

    if (transaction.signatures.length >= this.requiredSignatures) {
      transaction.status = "approved";
    }

    return {
      success: true,
      message: "Ký giao dịch thành công",
      transaction,
      signaturesNeeded: Math.max(0, this.requiredSignatures - transaction.signatures.length),
    };
  }

  executeTransaction(txId) {
    const transaction = this.transactions.get(txId);
    if (!transaction) {
      throw new Error("Không tìm thấy giao dịch");
    }
    if (transaction.status === "executed") {
      throw new Error("Giao dịch đã được thực thi trước đó");
    }
    if (transaction.status === "cancelled") {
      throw new Error("Giao dịch đã bị hủy");
    }
    if (transaction.signatures.length < this.requiredSignatures) {
      throw new Error(
        `Chưa đủ chữ ký phê duyệt (cần ${this.requiredSignatures - transaction.signatures.length} chữ ký nữa)`
      );
    }

    transaction.status = "executed";
    transaction.executedAt = new Date();
    transaction.executionTxHash = ethers.keccak256(
      ethers.toUtf8Bytes(
        JSON.stringify({
          id: transaction.id,
          payloadHash: transaction.payloadHash,
          signatures: transaction.signatures.map((s) => s.signature),
          executedAt: transaction.executedAt.toISOString(),
        })
      )
    );

    return {
      success: true,
      message: "Thực thi giao dịch Multi-Sig thành công",
      transaction,
    };
  }

  cancelTransaction(txId) {
    const transaction = this.transactions.get(txId);
    if (!transaction) {
      throw new Error("Không tìm thấy giao dịch");
    }
    if (transaction.status === "executed" || transaction.status === "cancelled") {
      throw new Error("Không thể hủy giao dịch đã thực thi hoặc đã hủy");
    }

    transaction.status = "cancelled";
    return {
      success: true,
      message: "Đã hủy giao dịch",
      transaction,
    };
  }

  getStats() {
    const transactions = Array.from(this.transactions.values());
    return {
      totalSigners: this.signersMeta.length,
      requiredSignatures: this.requiredSignatures,
      totalTransactions: transactions.length,
      pendingTransactions: transactions.filter((t) => t.status === "pending").length,
      approvedTransactions: transactions.filter((t) => t.status === "approved").length,
      executedTransactions: transactions.filter((t) => t.status === "executed").length,
      cancelledTransactions: transactions.filter((t) => t.status === "cancelled").length,
    };
  }
}

export default new MultiSigService();
