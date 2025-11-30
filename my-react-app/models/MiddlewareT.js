import jwt from "jsonwebtoken";
import { teacherJwt } from "./models/MiddlewareT.js";

//  Middleware to verify Teacher JWT token
export const teacherJwt = (req, res, next) => {
  try {
    //  Get token from cookie
    const token = req.cookies.teacherToken;

    if (!token)
      return res.status(401).json({ message: "Unauthorized: No token provided" });

    //  Verify token
    const decoded = jwt.verify(token, process.env.TEACHER_SECRET);

    //  Attach teacher ID to request
    req.teacher = decoded.id;

    next();
  } catch (error) {
    console.error("JWT Verify Error:", error);
    res.status(401).json({ message: "Unauthorized: Invalid or expired token" });
  }
};
