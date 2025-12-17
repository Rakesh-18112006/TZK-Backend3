# Quick Setup Guide

## 🚀 Quick Start (5 minutes)

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Create `.env` File
Copy `.env.example` to `.env` and fill in your credentials:

```bash
# Windows
copy .env.example .env

# Linux/Mac
cp .env.example .env
```

### Step 3: Configure Environment Variables

**Minimum required for testing:**

1. **MongoDB URI** (local or Atlas)
   ```
   MONGODB_URI=mongodb://localhost:27017/tzk25_db
   ```

2. **JWT Secret** (generate a random string)
   ```
   JWT_SECRET=your_random_secret_key_here
   ```

3. **Google Client ID** (get from Google Cloud Console)
   ```
   GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
   ```

4. **Razorpay Keys** (get from Razorpay Dashboard)
   ```
   RAZORPAY_KEY_ID=rzp_test_xxxxx
   RAZORPAY_KEY_SECRET=your_secret_here
   ```

### Step 4: Start MongoDB
```bash
# If using local MongoDB, make sure it's running
# Windows: Usually runs as a service
# Linux/Mac: sudo systemctl start mongod
```

### Step 5: Create First Admin
```bash
npm run create-admin
```

### Step 6: Start Server
```bash
# Development mode
npm run dev

# Production mode
npm start
```

Server will run on `http://localhost:5000`

## ✅ Verification

1. **Check server is running:**
   ```bash
   curl http://localhost:5000
   # Should return: {"success":true,"message":"TZK25 Backend API is running"}
   ```

2. **Test admin login:**
   ```bash
   POST http://localhost:5000/admin/login
   Body: { "username": "admin", "password": "admin123" }
   ```

3. **Test Google OAuth:**
   ```bash
   POST http://localhost:5000/auth/google-login
   Body: { "token": "google_id_token_here" }
   ```

## 📝 Important Notes

- **First Admin**: Use `npm run create-admin` to create your first admin account
- **TZK IDs**: Auto-generated as `tzk250001`, `tzk250002`, etc. when users register
- **Payment**: Use Razorpay test mode for development
- **Google OAuth**: Make sure to add your frontend URL to authorized origins

## 🔗 API Base URL

All endpoints are prefixed:
- `/auth/*` - Authentication & Payment
- `/events/*` - Events
- `/workshops/*` - Workshops  
- `/admin/*` - Admin operations

See `README.md` for full API documentation.

