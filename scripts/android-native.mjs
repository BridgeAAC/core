import { copyFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const source = join(root, 'native', 'android');
const javaDir = join(root, 'android', 'app', 'src', 'main', 'java', 'org', 'bridgeaac', 'app');
const gradleFile = join(root, 'android', 'app', 'build.gradle');
const wearable = 'com.google.android.gms:play-services-wearable:20.0.1';

if (!existsSync(javaDir) || !existsSync(gradleFile)) {
  console.error('No Android project found. Run "npx cap add android" first.');
  process.exit(1);
}

for (const name of readdirSync(source)) {
  if (name.endsWith('.java')) copyFileSync(join(source, name), join(javaDir, name));
}

const gradle = readFileSync(gradleFile, 'utf8');
if (!gradle.includes('play-services-wearable')) {
  const patched = gradle.replace(/^dependencies\s*\{/m, (m) => `${m}\n    implementation "${wearable}"`);
  if (patched === gradle) {
    console.error('Could not find the dependencies block in android/app/build.gradle.');
    process.exit(1);
  }
  writeFileSync(gradleFile, patched);
}

console.log('Added Wear OS phrase sync to the Android project.');
