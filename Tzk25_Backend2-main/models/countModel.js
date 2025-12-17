import mongoose from 'mongoose';

const countSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  sequence_value: { type: Number, default: 0 }
});

const CountModel = mongoose.models.Count || mongoose.model('Count', countSchema);

async function getNextSequenceValue(sequenceName) {
  const updated = await CountModel.findOneAndUpdate(
    { _id: sequenceName },
    { $inc: { sequence_value: 1 } },
    { new: true, upsert: true }
  );
  return updated.sequence_value;
}

export { getNextSequenceValue };
export default CountModel;

