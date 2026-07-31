import { readFileSync, writeFileSync } from 'fs';
import { readdirSync, statSync } from 'fs';
import { join, extname } from 'path';

// Collect all .tsx and .ts files under src/
function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else if (['.tsx', '.ts'].includes(extname(entry))) files.push(full);
  }
  return files;
}

const files = walk('src');

let totalChanges = 0;

for (const file of files) {
  let c = readFileSync(file, 'utf8');
  const before = c;

  // Replace user names — all variants
  c = c.replace(/\bJane Kumar\b/g, 'Demo User');
  c = c.replace(/\bRavi Kumar\b/g, 'Demo User');
  c = c.replace(/\bJane\b(?! +(Kumar|Doe|Smith))/g, 'Demo');   // standalone "Jane"
  c = c.replace(/\bRavi\b/g, 'Demo');                            // standalone "Ravi"
  // Avatar initials
  c = c.replace(/>J</g, '>D<');
  c = c.replace(/>R</g, '>D<');

  // Update weekly insights dates to be relative to today
  // mockWeeklyInsights uses hardcoded 'Jan 22' etc — replace with dynamic-looking labels
  c = c.replace(/'Jan 8'/g, "'-6w'");
  c = c.replace(/'Jan 15'/g, "'-5w'");
  c = c.replace(/'Jan 22'/g, "'-4w'");
  c = c.replace(/'Jan 29'/g, "'-1w'");
  c = c.replace(/'Dec 25'/g, "'-7w'");
  c = c.replace(/'Jan 1'/g, "'-6w'");

  if (c !== before) {
    writeFileSync(file, c, 'utf8');
    totalChanges++;
    console.log('Updated:', file);
  }
}

console.log(`Done — ${totalChanges} files updated`);
