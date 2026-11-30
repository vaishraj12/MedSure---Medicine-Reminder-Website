import jwt from 'jsonwebtoken';

// Runs before protected routes. Reads "Authorization: Bearer <token>",
// verifies it, and attaches the user's id to the request.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Not logged in' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = payload.id;
    next(); // pass control to the actual route
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}