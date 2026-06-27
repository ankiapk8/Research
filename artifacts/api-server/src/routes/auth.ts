import { Router, type IRouter, type Request, type Response, type NextFunction } from "express";
import bcrypt from "bcryptjs";

const router: IRouter = Router();

const APP_USERNAME = process.env.APP_USERNAME ?? "";
const APP_PASSWORD_HASH = process.env.APP_PASSWORD_HASH ?? "";

router.post("/auth/login", async (req: Request, res: Response) => {
  const { username, password } = req.body as { username?: string; password?: string };

  if (!username || !password) {
    res.status(400).json({ error: "Username and password are required." });
    return;
  }

  const usernameMatch = username === APP_USERNAME;
  const passwordMatch = APP_PASSWORD_HASH
    ? await bcrypt.compare(password, APP_PASSWORD_HASH)
    : false;

  if (!usernameMatch || !passwordMatch) {
    res.status(401).json({ error: "Invalid credentials." });
    return;
  }

  req.session.authenticated = true;
  req.session.username = username;
  res.json({ ok: true, username });
});

router.post("/auth/logout", (req: Request, res: Response) => {
  req.session.destroy(() => {
    res.json({ ok: true });
  });
});

router.get("/auth/me", (req: Request, res: Response) => {
  if (req.session.authenticated) {
    res.json({ authenticated: true, username: req.session.username });
  } else {
    res.status(401).json({ authenticated: false });
  }
});

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (req.session.authenticated) {
    next();
    return;
  }
  res.status(401).json({ error: "Unauthorized" });
}

export default router;
