const jwt = require('jsonwebtoken');

/**
 * Middleware to verify JWT token
 * This function runs BEFORE reaching the route handler
 * It checks if the user has a valid authentication token
 */
function authenticateToken(req, res, next) {
    // Get token from Authorization header
    // Header format: "Bearer eyJhbGciOiJIUzI1NiIs..."
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Extract token part
    
    if (!token) {
        return res.status(401).json({ error: 'Access denied. No token provided.' });
    }
    
    try {
        // Verify token using secret key
        // jwt.verify() throws error if token is invalid or expired
        const verified = jwt.verify(token, process.env.JWT_SECRET);
        req.user = verified; // Attach user info to request for routes to use
        next(); // Continue to the actual route handler
    } catch (error) {
        res.status(403).json({ error: 'Invalid or expired token.' });
    }
}

/**
 * Middleware factory that checks if user has allowed role
 * @param {...string} allowedRoles - List of roles allowed to access
 * Returns a middleware function that checks user's role
 */
function authorizeRole(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Not authenticated' });
        }
        
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({ 
                error: `Access forbidden. Requires role: ${allowedRoles.join(' or ')}` 
            });
        }
        
        next(); // User has permission, continue
    };
}

module.exports = { authenticateToken, authorizeRole };