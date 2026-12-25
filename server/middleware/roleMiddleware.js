/**
 * Module Owner: Gollagari Akash Reddy (Authentication & User Management)
 * Middleware to enforce role-based access control (RBAC) for admin, organiser, attendee.
 */
const AppError = require('../utils/AppError');

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          `Access denied. Role '${req.user.role}' is not permitted to perform this action.`,
          403
        )
      );
    }
    return next();
  };
}

module.exports = authorize;
