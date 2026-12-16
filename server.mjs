// Local preview server. Defaults to localhost; set HOST to reach it from other devices.
import { serve } from "./e2e/pw.mjs";
const s = await serve({ host: process.env.HOST ?? "127.0.0.1", port: Number(process.env.PORT ?? 4883) });
console.log(`Don't Eat Me is open at ${s.url}`);
