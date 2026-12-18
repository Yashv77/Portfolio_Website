import 'dotenv/config';
import { initDatastore } from './datastore.js';
import { updateAdminCredentials } from './auth.js';

const [, , emailArg, passwordArg] = process.argv;
if (!emailArg || !passwordArg || passwordArg.length < 8) {
  console.error('Usage: npm run set-password -- <email> <newPassword(min 8 chars)>');
  process.exit(1);
}

await initDatastore();
await updateAdminCredentials(emailArg, passwordArg);
console.log(`Updated admin credentials for ${emailArg.trim().toLowerCase()}`);
