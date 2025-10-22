// scripts/resetAdmin.ts
import "dotenv/config"
import { storage } from "../server/storage";
import { hashPassword } from "../server/auth";

async function resetAdmin() {
  try {
    const username = "admin";
    const password = "admin";
    const admin = await storage.getAdminByUsername(username);
    const hashed = await hashPassword(password);

    if (!admin) {
      await storage.createAdmin({ id: 1, username, password: hashed });
      console.log(`✔ Created admin user with password '${password}'`);
    } else {
      await storage.updateAdminPassword(admin.id, hashed);
      await storage.clearOneTimePassword(admin.id);
      console.log("✔ Admin password reset and OTP cleared");
    }

    process.exit(0);
  } catch (err) {
    console.error("✖ Failed to reset admin password:", err);
    process.exit(1);
  }
}

resetAdmin();
