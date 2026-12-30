import fs from 'node:fs';
import path from 'node:path';

const gradlePath = path.resolve('android/app/build.gradle');
const versionCode = Number(process.env.SAVEJAR_VERSION_CODE || '1');
const versionName = process.env.SAVEJAR_VERSION_NAME || '0.1.1';
const keystorePath = process.env.SAVEJAR_KEYSTORE_PATH || 'savejar-release.p12';
const keyAlias = process.env.SAVEJAR_KEY_ALIAS || 'savejar';

if (!fs.existsSync(gradlePath)) {
  console.error(`Missing ${gradlePath}`);
  process.exit(1);
}

let content = fs.readFileSync(gradlePath, 'utf8');

// 1. Update versionCode & versionName so Android recognizes newer releases seamlessly
content = content.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
content = content.replace(
  /versionName\s+"[^"]+"/,
  `versionName "${versionName}"`
);

// 2. Inject persistent release signingConfig reading password from env
const releaseSigningBlock = `        release {
            storeFile file('${keystorePath.replace(/\\/g, '/')}')
            storePassword System.getenv('SAVEJAR_KEYSTORE_PASSWORD')
            keyAlias '${keyAlias}'
            keyPassword System.getenv('SAVEJAR_KEYSTORE_PASSWORD')
            storeType 'PKCS12'
        }`;

if (!content.includes('storeType \'PKCS12\'')) {
  content = content.replace(
    /signingConfigs\s*\{[\s\S]*?debug\s*\{[\s\S]*?\}/,
    (match) => `${match}\n${releaseSigningBlock}`
  );
}

// 3. Switch release buildType to use signingConfigs.release instead of signingConfigs.debug
content = content.replace(
  /(release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
  '$1signingConfig signingConfigs.release'
);

fs.writeFileSync(gradlePath, content, 'utf8');
console.log(
  `Configured Android release signing (versionName=${versionName}, versionCode=${versionCode}).`
);
