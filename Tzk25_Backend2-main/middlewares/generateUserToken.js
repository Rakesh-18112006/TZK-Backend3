import dotenv from "dotenv";
dotenv.config();
import jwt from "jsonwebtoken";
export const generateUserToken = async(user) => {
  const token = jwt.sign(
    {
      id: user.id,
      email: user.email,
      role: "user",
    },
    process.env.JWT_SECRET,
    { expiresIn: "12h" }
  );
  console.log(token);
  return token;
};  