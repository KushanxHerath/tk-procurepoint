const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const { hasPermission } = require("../services/permissionService");

function getSriLankaDateStr(date = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    try {
      token = req.headers.authorization.split(" ")[1];

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const todayStr = getSriLankaDateStr(new Date());
      const tokenDayStr =
        decoded.loginDate ||
        (typeof decoded.iat === "number"
          ? getSriLankaDateStr(new Date(decoded.iat * 1000))
          : null);

      if (tokenDayStr && tokenDayStr !== todayStr) {
        return res.status(401).json({
          success: false,
          code: "SESSION_EXPIRED",
          message:
            "A new day has started. Please log in with your credentials.",
        });
      }

      const user = await User.findById(decoded.id).select("-password");

      if (!user) {
        return res.status(401).json({
          success: false,
          code: "SESSION_EXPIRED",
          message: "User account not found.",
        });
      }

      req.user = user;

      return next();
    } catch (error) {
      return res.status(401).json({
        success: false,
        code: "SESSION_EXPIRED",
        message: "Session expired. Please log in again.",
      });
    }
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      code: "SESSION_EXPIRED",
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

const authorizeOwnerOrPurchaseHistoryToken = async (req, res, next) => {
  try {
    if (await hasPermission(req.user?.role, "viewPurchaseHistoryDirect")) {
      return next();
    }

    const canUseAuthView = await hasPermission(
      req.user?.role,
      "useAuthorizedPurchaseHistory",
    );
    const viewToken = req.headers["x-owner-auth-token"];

    if (canUseAuthView && viewToken) {
      try {
        const decoded = jwt.verify(String(viewToken), process.env.JWT_SECRET);
        if (
          decoded.purpose === "purchase_history_view" &&
          String(decoded.authorizedForId) === String(req.user?._id)
        ) {
          req.ownerViewAuth = decoded;
          return next();
        }
      } catch {
        return res.status(403).json({
          success: false,
          message:
            "Owner authorization expired or invalid. Please re-authorize to view Purchase History.",
        });
      }
    }

    return res.status(403).json({
      success: false,
      message:
        "Access denied! Owner authorization is required to view Purchase History.",
    });
  } catch (err) {
    return res.status(500).json({
      success: false,
      message: err.message,
    });
  }
};

module.exports = { protect, authorize, authorizeOwnerOrPurchaseHistoryToken };
