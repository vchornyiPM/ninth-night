#!/bin/sh
# Builds dist/ninth-night.apk from dist/Ninth-Night-3D.html without Gradle.
# Needs Android SDK (platform 36, build-tools 36.0.0) and a JDK. Run `npm run apk`.
set -eu
SDK=${ANDROID_HOME:-$HOME/Library/Android/sdk}
BT=$SDK/build-tools/${BUILD_TOOLS:-36.0.0}
JAR=$SDK/platforms/${PLATFORM:-android-36}/android.jar
OUT=android/build
KS=android/release.jks
PASSFILE=android/keystore.pass
VERSION=$(node -p 'require("./package.json").version')

test -f dist/Ninth-Night-3D.html || { echo "Run npm run build first" >&2; exit 1; }
rm -rf "$OUT"
mkdir -p "$OUT/res/mipmap-xxxhdpi" "$OUT/assets" "$OUT/classes" "$OUT/dex"
cp dist/Ninth-Night-3D.html "$OUT/assets/index.html"
sips -s format png -c 560 560 src/game/face.webp --out "$OUT/face.png" >/dev/null
sips -z 192 192 "$OUT/face.png" --out "$OUT/res/mipmap-xxxhdpi/ic_launcher.png" >/dev/null

"$BT/aapt2" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest android/AndroidManifest.xml \
  -R "$OUT/res.zip" -A "$OUT/assets" --min-sdk-version 24 --target-sdk-version 36 \
  --version-code "$(date +%y%m%d%H)" --version-name "$VERSION"
javac --release 17 -nowarn -classpath "$JAR" -d "$OUT/classes" $(find android/src -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

# One local key for every build, so new APKs install over old ones and keep saves.
if [ ! -f "$KS" ]; then
  LC_ALL=C tr -dc 'A-Za-z0-9' </dev/urandom | head -c 24 >"$PASSFILE"
  keytool -genkeypair -keystore "$KS" -storepass:file "$PASSFILE" -alias ninth -keyalg RSA \
    -keysize 3072 -validity 10000 -dname "CN=Ninth Night" >/dev/null 2>&1
fi
"$BT/apksigner" sign --ks "$KS" --ks-pass "file:$PASSFILE" --out dist/ninth-night.apk "$OUT/aligned.apk"
"$BT/apksigner" verify dist/ninth-night.apk
echo "dist/ninth-night.apk $(du -h dist/ninth-night.apk | cut -f1)"
