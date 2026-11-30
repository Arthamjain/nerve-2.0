"""Add a release signing config to the prebuilt android/app/build.gradle, read from env."""
import re, sys
p = 'android/app/build.gradle'
s = open(p).read()
block = '''
        release {
            storeFile file(System.getenv("NERVE_KEYSTORE") ?: "nerve-upload.p12")
            storePassword System.getenv("NERVE_KEYSTORE_PASSWORD")
            keyAlias System.getenv("NERVE_KEY_ALIAS")
            keyPassword System.getenv("NERVE_KEYSTORE_PASSWORD")
            storeType "pkcs12"
        }
'''
s = re.sub(r'(signingConfigs\s*\{)', r'\1' + block, s, count=1)
# release build type: use the release config instead of debug
s = re.sub(r'(buildTypes\s*\{.*?release\s*\{.*?)signingConfig signingConfigs\.debug', r'\1signingConfig signingConfigs.release', s, count=1, flags=re.S)
open(p, 'w').write(s)
print('release signing wired' if 'signingConfigs.release' in s else 'WARNING: could not wire release signing', file=sys.stderr)
