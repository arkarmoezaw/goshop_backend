import jwt from "jsonwebtoken";

const ROLES = {
  USER: 1,
  SELLER: 2,
  ADMIN: 3,
};

export async function verifyToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res
      .status(401)
      .json({ message: "Access Denied: No Token Provided!" });
  }

  try {
    const verified = jwt.verify(token, process.env.ACCESS_TOKEN);
    req.user = verified;
    next();
  } catch (error) {
    res.status(403).json({ message: "Invalid or Expired Token" });
  }
}

export function authorizeHierarchy(minRequiredRole) {
  return (req, res, next) => {
    const userRole = req.user.role.toUpperCase();
    const userLevel = ROLES[userRole] || 0;
    const requiredLevel = ROLES[minRequiredRole.toUpperCase()];

    if (userLevel >= requiredLevel) {
      return next();
    }

    return res.status(403).json({
      message: "Access Denied: You do not have sufficient permissions.",
    });
  };
}
