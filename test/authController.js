import { generateAccessToken, generateRefreshToken } from "../utils/token.js";
import { sendSuccess, sendError } from "../utils/responseHandler.js";
import User from "../models/user.model.js";

//Register
export async function register(req, res) {
  const { name, email, password } = req.body;
  try {
    if (!name || !email || !password) {
      return sendError(res, "Please fill all the fields", 400);
    }

    if (password.length < 6) {
      return sendError(res, "Password must be at least 6 characters", 400);
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return sendError(res, "User already exists", 409);
    }

    const user = await User.create({ name, email, password });
    sendSuccess(
      res,
      {
        name: user.name,
        email: user.email,
        role: user.role,
        token: generateAccessToken(user._id),
      },
      "User created successfully",
      201,
    );
  } catch (error) {
    sendError(res, "Internal server error");
  }
}

//Login
export async function login(req, res) {
  const { email, password } = req.body;
  try {
    if (!email || !password) {
      return sendError(res, "Please fill all the fields", 400);
    }

    const user = await User.findOne({ email });
    if (user && (await user.matchPassword(password))) {
      const accessToken = generateAccessToken(user._id);
      const refreshToken = generateRefreshToken(user._id);

      user.refreshTokens.push(refreshToken);
      await user.save();

      res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      sendSuccess(
        res,
        {
          name: user.name,
          email: user.email,
          role: user.role,
          accessToken,
        },
        "User logged in successfully",
        200,
      );
    } else {
      return sendError(res, "Invalid credentials", 401);
    }
  } catch (error) {
    sendError(res, "Internal server error");
  }
}

//Profile
export async function profile(req, res) {
  try {
    const user = req.user;

    if (!user) {
      return sendError(res, "User not found", 404);
    }
    sendSuccess(
      res,
      {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        address: user.address,
        createdAt: user.createdAt,
      },
      "Profile fetched successfully",
    );
  } catch (error) {
    sendError(res, "Internal server error");
  }
}

//RefreshToken
export async function refreshToken(req, res) {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    return sendError(res, "Unauthorized: No token provided", 401);
  }

  try {
    const user = await User.findOne({ refreshTokens: refreshToken });

    if (!user) {
      return sendError(res, "Unauthorized: Invalid session", 401);
    }

    await jwt.verify(refreshToken, process.env.REFRESH_SECRET);

    user.refreshTokens = user.refreshTokens.filter(t => t !== refreshToken);

    const newRefreshToken = generateRefreshToken(user._id);
    const newAccessToken = generateAccessToken(user._id);

    user.refreshTokens.push(newRefreshToken);
    await user.save();

    res.cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    sendSuccess(res, { accessToken: newAccessToken }, "Access token refreshed");
  } catch (error) {
    console.error("Refresh Token Error:", error.message);
    sendError(res, "Session expired or invalid token", 403);
  }
}

//Logout
export async function logout(req, res) {
  const token = req.cookies.refreshToken;
  const user = await User.findOne({ refreshTokens: token });

  if (user) {
    user.refreshTokens = user.refreshTokens.filter(t => t !== token);
    await user.save();
  }

  res.clearCookie("refreshToken");
  sendSuccess(res, null, "Logged out successfully", 204);
}

//Protect
export async function protect(req, res, next) {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  }

  if (!token) {
    return sendError(res, "Not authorized, token missing", 401);
  }

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN);
    req.user = await User.findById(decoded._id).select("-password");

    if (!req.user) {
      return sendError(res, "User no longer exists", 401);
    }
    next();
  } catch (error) {
    sendError(res, "Not authorized, token invalid", 401);
  }
}

//IsAdmin
export async function isAdmin(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (user && user.role === "admin") next();
    else
      return sendError(res, "Access denied. Admin privileges required.", 403);
  } catch (error) {
    sendError(res, "Internal server error");
  }
}

export function sendSuccess(
  res,
  result = null,
  message = "Request successful",
  status = 200,
) {
  return res.status(status).json({
    success: true,
    message,
    result,
  });
}

export function sendError(res, message, statusCode = 500) {
  return res.status(statusCode).json({
    success: false,
    message,
  });
}

import jwt from "jsonwebtoken";

export function generateAccessToken(id) {
  return jwt.sign({ id }, process.env.ACCESS_TOKEN, { expiresIn: 15 * 60 });
}

export function generateRefreshToken(id) {
  return jwt.sign({ id }, process.env.REFRESH_TOKEN, { expiresIn: "7d" });
}
