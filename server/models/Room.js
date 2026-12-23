const mongoose = require('mongoose');

const roomSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    organisationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organisation',
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  }
);

// Same room name (e.g. "Ganga") can exist in different organisations,
// while duplicates within the same organisation are prevented.
roomSchema.index({ organisationId: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Room', roomSchema);
