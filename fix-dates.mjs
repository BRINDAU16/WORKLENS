import { readFileSync, writeFileSync } from 'fs';

let c = readFileSync('src/utils/mockData.ts', 'utf8');

// Replace the 4 hardcoded delivery dates in RAW array
c = c.replace(/'Jan 27'/g, 'DATE_MINUS3');
c = c.replace(/'Jan 28'/g, 'DATE_MINUS2');
c = c.replace(/'Jan 29'/g, 'DATE_MINUS1');
c = c.replace(/'Jan 30'/g, 'DATE_TODAY');

// Replace hardcoded 7-day chart arrays
c = c.replace(
  "const DAYS = ['Jan 24', 'Jan 25', 'Jan 26', 'Jan 27', 'Jan 28', 'Jan 29', 'Jan 30'];",
  'const DAYS = CHART_DAY_DATES;'
);
c = c.replace(
  "const DAY_LABELS = ['Fri', 'Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu'];",
  'const DAY_LABELS = CHART_DAY_LABELS;'
);

// Fix the todayJobs filter
c = c.replace(
  "const todayJobs   = blrDeliveries.filter(d => d.date === 'Jan 30');",
  'const todayJobs   = blrDeliveries.filter(d => d.date === DATE_TODAY);'
);

writeFileSync('src/utils/mockData.ts', c, 'utf8');
console.log('mockData dates updated successfully');
