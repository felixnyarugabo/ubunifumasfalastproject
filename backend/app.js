
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer } from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";

import communityRoutes from "./routes/communityRoutes.js";
import messagingRoutes from "./routes/messagingRoutes.js";
import adminApprovalRoutes from "./routes/adminApprovalRoutes.js";
import studentRoutes from "./routes/studentRoutes.js";
import teacherRoutes from "./routes/teacherRoutes.js";
import classRoutes from "./routes/classRoutes.js";
import parentRoutes from "./routes/parentRoutes.js";
import subjectRoutes from "./routes/subjectRoutes.js";
import attendanceRoutes from "./routes/attendanceRoutes.js";
import timetableRoutes from "./routes/timetableRoutes.js";
import examRoutes from "./routes/examRoutes.js";
import resultRoutes from "./routes/resultRoutes.js";
import feeRoutes from "./routes/feeRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import settingRoutes from "./routes/settingRoutes.js";
import authRoutes from "./routes/authRoutes.js";
import officialRoutes from "./routes/officialRoutes.js";
import studentPortalRoutes from "./routes/studentPortalRoutes.js";
import courseRoutes from "./routes/courseRoutes.js";
import lessonRoutes from "./routes/lessonRoutes.js";
import materialRoutes from "./routes/materialRoutes.js";
import visitorRoutes from "./routes/visitorRoutes.js";
import homepageRoutes from "./routes/homepageRoutes.js";

import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import dotenv from "dotenv";
import pool from "./config/db.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
    contentSecurityPolicy: {
      directives: {
        imgSrc: ["'self'", "data:", "http://localhost:5000"]
      }
    }
  })
);

app.use(morgan("dev"));

// Allow access to uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API routes
app.use("/api/students", studentRoutes);
app.use("/api/teachers", teacherRoutes);
app.use("/api/classes", classRoutes);
app.use("/api/parents", parentRoutes);
app.use("/api/subjects", subjectRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/timetable", timetableRoutes);
app.use("/api/exams", examRoutes);
app.use("/api/results", resultRoutes);
app.use("/api/fees", feeRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/settings", settingRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/admin/officials", officialRoutes);
app.use("/api/admin/approvals", adminApprovalRoutes);
app.use("/api/student-portal", studentPortalRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/materials", materialRoutes);

// Existing community group chat
app.use("/api/community", communityRoutes);

// New private messaging API
app.use("/api/messaging", messagingRoutes);

// Existing visitor messages
app.use("/api/visitors", visitorRoutes);

// Public homepage content and admin editing
app.use("/api/homepage", homepageRoutes);

// Home route
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "School Management System API is running!"
  });
});

// Database test
app.get("/api/test-db", async (req, res) => {
  try {
    const [result] = await pool.query(
      "SELECT DATABASE() AS databaseName"
    );

    res.json({
      success: true,
      message: "Database connected successfully!",
      database: result[0].databaseName
    });
  } catch (error) {
    console.error(error.message);

    res.status(500).json({
      success: false,
      message: "Database connection failed."
    });
  }
});

// Create HTTP server
const httpServer = createServer(app);

// Create Socket.IO server
const io = new Server(httpServer, {
  cors: {
    origin: [
      "http://localhost:5173",
      "http://127.0.0.1:5173"
    ],
    methods: ["GET", "POST"]
  }
});

// Authenticate every chat connection using the existing JWT
io.use((socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required."));
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const allowedRoles = ["admin", "teacher", "student"];

    if (!decoded.id || !allowedRoles.includes(decoded.role)) {
      return next(
        new Error("You are not allowed to join this chat.")
      );
    }

    socket.user = decoded;

    next();
  } catch (error) {
    next(new Error("Invalid or expired login session."));
  }
});

// Handle authenticated community and private messaging members
io.on("connection", (socket) => {

  // Existing school-wide community room
  socket.join("school-community");

  // Private room belonging to this authenticated user
  // The ID comes from the verified JWT, not from the client.
  socket.join(`user:${socket.user.id}`);

  console.log(
    `User connected: ${socket.user.role}, ID: ${socket.user.id}`
  );

  socket.on("disconnect", () => {
    console.log(
      `User disconnected: ID ${socket.user.id}`
    );
  });
});

// Make Socket.IO available to Express controllers
app.set("io", io);

// Start server
async function startServer() {
  try {
    await pool.query("SELECT 1");

    console.log("MySQL connected successfully!");

    httpServer.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log("School community chat server is ready!");
      console.log("Private messaging server is ready!");
    });

  } catch (error) {
    console.error(
      "Database connection failed:",
      error.message
    );

    process.exit(1);
  }
}

startServer();

