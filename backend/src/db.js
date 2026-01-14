const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    createdAt: { type: Date, default: Date.now, index: true },
    reporterKey: { type: String, index: true },
    reporterIp: String,
    reporterDeviceId: String,
    reportedKey: { type: String, index: true },
    reportedIp: String,
    reportedDeviceId: String,
    mode: { type: String, enum: ['text', 'video'] },
    reason: String
  },
  { versionKey: false }
);

const banSchema = new mongoose.Schema(
  {
    createdAt: { type: Date, default: Date.now, index: true },
    key: { type: String, index: true },
    type: { type: String, enum: ['ban', 'shadowban'] },
    reason: String,
    expiresAt: { type: Date, index: true }
  },
  { versionKey: false }
);

const abuseSchema = new mongoose.Schema(
  {
    createdAt: { type: Date, default: Date.now, index: true },
    key: { type: String, index: true },
    ip: String,
    deviceId: String,
    kind: { type: String, enum: ['flood', 'cooldown', 'invalid', 'other'] },
    detail: String
  },
  { versionKey: false }
);

let Report;
let Ban;
let AbuseEvent;

async function connectDb(uri) {
  if (!uri) return { enabled: false };
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000
  });

  Report = mongoose.models.Report || mongoose.model('Report', reportSchema);
  Ban = mongoose.models.Ban || mongoose.model('Ban', banSchema);
  AbuseEvent = mongoose.models.AbuseEvent || mongoose.model('AbuseEvent', abuseSchema);

  return { enabled: true };
}

function getModels() {
  return { Report, Ban, AbuseEvent };
}

module.exports = { connectDb, getModels };
