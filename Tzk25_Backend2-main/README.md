# TZK25 Backend

Node.js + Express + MongoDB + Mongoose backend for TZK25 event management system.

## Features

- 🔐 Google OAuth Authentication
- 💳 Razorpay Payment Integration
- 👥 User Management with auto-generated TZK IDs
- 🎯 Event Management (CRUD operations)
- 🎓 Workshop Management (CRUD + Student Registration)
- 🔒 Admin Authentication with JWT
- 📄 Pagination and Filtering

## Environment Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Create `.env` File

Copy the `.env.example` file to `.env`:

```bash
cp .env.example .env
```

### 3. Configure Environment Variables

Open `.env` and fill in the following values:

#### MongoDB Configuration

**Option A: Local MongoDB**
```
MONGODB_URI=mongodb://localhost:27017/tzk25_db
```

**Option B: MongoDB Atlas (Cloud)**
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a free cluster
3. Create a database user
4. Whitelist your IP address (or use `0.0.0.0/0` for development)
5. Get your connection string:
```
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/tzk25_db?retryWrites=true&w=majority
```

#### JWT Secret

Generate a strong random string for JWT token signing:

```bash
# On Linux/Mac
openssl rand -base64 32

# Or use any random string generator
```

```
JWT_SECRET=your_generated_secret_key_here
```

#### Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Enable **Google+ API** or **Google Identity Services**
4. Go to **Credentials** → **Create Credentials** → **OAuth 2.0 Client ID**
5. Choose **Web application**
6. Add authorized JavaScript origins:
   - `http://localhost:3000` (for development)
   - Your production domain
7. Add authorized redirect URIs:
   - `http://localhost:3000` (for development)
   - Your production callback URL
8. Copy the **Client ID**:

```
GOOGLE_CLIENT_ID=your_google_client_id_here.apps.googleusercontent.com
```

#### Razorpay Setup

1. Go to [Razorpay Dashboard](https://dashboard.razorpay.com/)
2. Sign up or log in
3. Go to **Settings** → **API Keys**
4. Generate **Test Keys** (for development) or **Live Keys** (for production)
5. Copy **Key ID** and **Key Secret**:

```
RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxxx
RAZORPAY_KEY_SECRET=your_razorpay_key_secret_here
```

**Note:** For testing, use Razorpay's test mode. Test cards are available in their documentation.

### 4. Start MongoDB (if using local)

**Windows:**
```bash
# If MongoDB is installed as a service, it should start automatically
# Or start manually:
mongod
```

**Linux/Mac:**
```bash
# Using Homebrew (Mac)
brew services start mongodb-community

# Using systemd (Linux)
sudo systemctl start mongod
```

### 5. Run the Server

**Development mode (with auto-reload):**
```bash
npm run dev
```

**Production mode:**
```bash
npm start
```

The server will start on `http://localhost:5000` (or the PORT specified in `.env`).

## API Endpoints

### Authentication Routes (`/auth`)

- `POST /auth/google-login` - Google OAuth login
- `POST /auth/create-order` - Create Razorpay order
- `POST /auth/verify-payment` - Verify payment and create user

### Event Routes (`/events`)

- `GET /events` - Get all events (with optional `?dep=` filter and pagination)
- `GET /events/:id` - Get event by ID
- `POST /events` - Create event (Admin only)
- `PUT /events/:id` - Update event (Admin only)
- `DELETE /events/:id` - Delete event (Admin only)

### Workshop Routes (`/workshops`)

- `GET /workshops` - Get all workshops (with optional `?dep=` filter and pagination)
- `GET /workshops/:id` - Get workshop by ID
- `POST /workshops/:id/register` - Register for workshop
- `POST /workshops` - Create workshop (Admin only)
- `PUT /workshops/:id` - Update workshop (Admin only)
- `DELETE /workshops/:id` - Delete workshop (Admin only)

### Admin Routes (`/admin`)

- `POST /admin/login` - Admin login
- `POST /admin/create` - Create new admin (Admin only)
- `GET /admin/profile` - Get admin profile (Admin only)

## Creating First Admin

**Recommended: Using the script (easiest method):**

```bash
# Create admin with default credentials (username: admin, password: admin123)
npm run create-admin

# Or specify custom credentials
node scripts/createAdmin.js <username> <password> <role>
```

Example:
```bash
npm run create-admin
# or
node scripts/createAdmin.js admin mySecurePassword123 admin
```

**Alternative: Using API (after creating one manually in database):**
```bash
POST /admin/create
Headers: { Authorization: "Bearer <admin_jwt_token>" }
Body: { username: "admin", password: "securepassword", role: "admin" }
```

**Or create directly in MongoDB:**
```javascript
// In MongoDB shell or Compass
// Note: Password must be hashed with bcrypt
db.admins.insertOne({
  username: "admin",
  password: "$2a$10$hashed_password_here", // Use bcrypt to hash
  role: "admin"
})
```

## Project Structure

```
Tzk25_backend/
├── config/
│   ├── database.js          # MongoDB connection
│   └── razorpay.js          # Razorpay configuration
├── controllers/
│   ├── adminController.js   # Admin operations
│   ├── authController.js    # Auth & payment
│   ├── eventController.js   # Event CRUD
│   └── workshopController.js # Workshop CRUD
├── middlewares/
│   ├── auth.js              # JWT authentication
│   └── validation.js        # Duplicate name checks
├── models/
│   ├── Admin.js             # Admin schema
│   ├── CountModel.js        # Counter for TZK IDs
│   ├── Event.js             # Event schema
│   ├── User.js              # User schema
│   └── Workshop.js          # Workshop schema
├── routes/
│   ├── adminRoutes.js       # Admin routes
│   ├── authRoutes.js        # Auth routes
│   ├── eventRoutes.js       # Event routes
│   └── workshopRoutes.js    # Workshop routes
├── .env                     # Environment variables (not in git)
├── .env.example             # Environment template
├── .gitignore
├── package.json
├── README.md
└── server.js                # Main server file
```

## Testing

### Test Google OAuth

1. Send POST request to `/auth/google-login` with Google ID token
2. If user doesn't exist, frontend collects registration details
3. Create Razorpay order via `/auth/create-order`
4. After payment, verify via `/auth/verify-payment`

### Test Admin Login

```bash
POST /admin/login
Content-Type: application/json

{
  "username": "admin",
  "password": "yourpassword"
}
```

Response includes JWT token. Use it in Authorization header:
```
Authorization: Bearer <token>
```

## Security Notes

- Never commit `.env` file to version control
- Use strong JWT secrets in production
- Enable HTTPS in production
- Validate all inputs on frontend and backend
- Use Razorpay webhooks for payment verification in production
- Implement rate limiting for production

## Support

For issues or questions, please check the code comments or create an issue.

