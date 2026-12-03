// Points app.json at EAS Update and pins the runtime to Expo Go's SDK 58,
// so updates published to the "main" channel open in the free Expo Go app.
import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';

const file = new URL('../app.json', import.meta.url);
const app = JSON.parse(readFileSync(file, 'utf8'));
const id = app.expo.extra?.eas?.projectId;
if (!id) { console.error('No extra.eas.projectId: run eas init first.'); process.exit(1); }

app.expo.runtimeVersion = 'exposdk:58.0.0';
app.expo.updates = { ...app.expo.updates, url: `https://u.expo.dev/${id}` };
writeFileSync(file, JSON.stringify(app, null, 2) + '\n');

if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `project_id=${id}\n`);
console.log(`Configured updates for project ${id}`);
