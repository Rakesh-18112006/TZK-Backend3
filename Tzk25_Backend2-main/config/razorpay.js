import dotenv from "dotenv";
dotenv.config();
import Razorpay from 'razorpay';

// Check if environment variables are set
if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
  console.warn('⚠️  Warning: Razorpay credentials not found in environment variables');
  console.warn('Please ensure RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set in .env file');
}

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_RlckMDrutanqWY',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'pSu2rnKpY30PdJ27Osis7Lc8'
});

export default razorpay;

