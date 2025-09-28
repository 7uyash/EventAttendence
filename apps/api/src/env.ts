import dotenv from "dotenv";
import path from "path";

export function loadEnv(): void {
  const envPath = path.resolve(process.cwd(), ".env");
  dotenv.config({ path: envPath });
}
