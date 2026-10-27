const jwt = require("jsonwebtoken");
const User = require("../models/user.model");

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.id).select("-password");

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "User account not found.",
        });
      }

      req.user = await User.findById(decoded.id).select("-password");

      next();
    } catch (error) {
      return res
        .status(401)
        .json({
          success: false,
          message: "Not authorized, invalid Access Token",
        });
    }
  }

  if (!token) {
    return res
      .status(401)
      .json({
        success: false,
        message:
          "Not authorized, You must be a staff member to perform this action",
      });
  }
};

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    const rolesText = allowedRoles.join(" or ");
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied! You must be ${rolesText} to perform this action`,
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
