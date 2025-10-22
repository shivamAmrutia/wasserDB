import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { Admin } from "@shared/schema";


declare global {
  namespace Express {
    interface User extends Admin {
      otpPassword: string | null;
    }
  }
}

const scryptAsync = promisify(scrypt);

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// Utility: Generate and hash a one-time password
async function generateOtp(): Promise<{ otp: string; hashed: string }> {
  const otp = randomBytes(6).toString("hex"); // 12-char hex string
  const hashed = await hashPassword(otp);
  return { otp, hashed };
}

export async function initializeAdmin() {
  const admin = await storage.getAdminByUsername("admin");
  if (!admin) {
    const hashedPassword = await hashPassword("admin"); // Default password
    // Create initial admin user in memory
    await storage.createAdmin({
      id: 1,
      username: "admin",
      password: hashedPassword
    });
  }
}

export function setupAuth(app: Express) {
  // Make sure we have a session secret
  if (process.env.NODE_ENV === 'production' && !process.env.SESSION_SECRET) {
    throw new Error('SESSION_SECRET environment variable must be set in production');
  }
  
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || (process.env.NODE_ENV === 'test' ? 'test_secret' : 'dev_secret'),
    resave: false,
    saveUninitialized: false,
    store: storage.sessionStore,
    cookie: {
      secure: process.env.NODE_ENV === 'production',
      maxAge: 24 * 60 * 60 * 1000 // 24 hours
    }
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const admin = await storage.getAdminByUsername(username);
        
        if (!admin) return done(null, false);
        const isMain = await comparePasswords(password, admin.password);
        const isOtp = admin.otpPassword && await comparePasswords(password, admin.otpPassword);

        if(isMain) {
          return done(null, admin);
        }

        if(isOtp && admin.otpPassword) {
          const otpPassword = admin.otpPassword; // Type guard
          await storage.updateAdminPassword(admin.id, otpPassword);
          await storage.clearOneTimePassword(admin.id);
          return done(null, { 
            ...admin, 
            password: otpPassword // Now TypeScript knows this is string
          });
        }

        return done(null, false);

      } catch (error) {
        console.error("Authentication error:", error);
        return done(error);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const admin = await storage.getAdmin(id);
      done(null, admin);
    } catch (error) {
      console.error("Deserialization error:", error);
      done(error);
    }
  });

  app.post("/api/login", passport.authenticate("local"), async (req, res) => {
    if (!req.user) {
      return res.status(401).json({ message: "Authentication failed, no user found" });
    }

    const admin = await storage.getAdmin(req.user.id);
    if (!admin) {
      return res.status(404).json({ message: `Admin (ie the user) ${admin} was not found in the database` });
    }

    let recoveryPassword: string | undefined = undefined;

    // Only generate OTP if it doesn't already exist
    if (!admin?.otpPassword) {
      const { otp, hashed } = await generateOtp();
      await storage.setOneTimePassword(admin.id, hashed);
      recoveryPassword = otp; // Return plain OTP only this once
    }

    res.status(200).json({
      user: req.user,
      ...(recoveryPassword ? { recoveryPassword } : {})
    });
    
    // const { otp, hashed } = await generateOtp();
    // await storage.setOneTimePassword(req.user.id, hashed);
    // res.status(200).json({user: req.user, recoveryPassword: otp});
  });

  app.post("/api/change-password", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);

    const { currentPassword, newPassword } = req.body;
    const admin = await storage.getAdmin(req.user.id);

    if (!admin || !(await comparePasswords(currentPassword, admin.password))) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    const hashedNewPassword = await hashPassword(newPassword);
    await storage.updateAdminPassword(admin.id, hashedNewPassword);
    res.sendStatus(200);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });


  // *NOTE* this function is a little funky since doing an API call only to return the request user is not the best practices
  app.get("/api/user", (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });

  // Initialize admin user
  initializeAdmin();
}

