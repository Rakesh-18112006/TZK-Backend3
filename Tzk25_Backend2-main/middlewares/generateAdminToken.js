import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

export const generateAdminToken = async (admin) => {
  if (!admin || (!admin._id && !admin.id)) {
    throw new Error("Admin object required to generate token");
  }

  const token = jwt.sign(
    {
      id: admin._id || admin.id,
      role: "admin"
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  return token;
};
