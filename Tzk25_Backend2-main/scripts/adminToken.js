import jwt from "jsonwebtoken";
import dotenv from "dotenv";
dotenv.config();

  const token = jwt.sign(
    {
      id: "admin123",
      role: "admin"
    },
    "8f4a1d6fa93fed82c589ed0f98a724760c6886ba74570e16a2c9d6b92a8f5421e6c7d890b35af8d4301a4c362a9e71618b5857d03a5d0231f39a9c6cbf851223",
    { expiresIn: "7d" }
  );
  console.log(token);
  
