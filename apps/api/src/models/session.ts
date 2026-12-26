import mongoose from 'mongoose';

// One document per login. It holds a hash of the current refresh token,
// never the token itself, and MongoDB deletes it when expiresAt passes.
const sessionSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true },
  expiresAt: { type: Date, required: true, index: { expires: 0 } },
});

const Session = mongoose.model('Session', sessionSchema);

export default Session;
