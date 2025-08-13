import mongoose from "mongoose";

const UrlSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, index: true },
    longUrl: { type: String, required: true },
    createdByIp: { type: String },
    clicks: { type: Number, default: 0 },
    expiresAt: { type: Date, default: null }
  },
  { timestamps: true }
);

// Optional TTL index if using expiration
UrlSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Url", UrlSchema);
