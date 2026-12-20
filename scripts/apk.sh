#!/bin/sh
# Builds dist/ninth-night.apk from dist/Ninth-Night-3D.html without Gradle.
# Needs Android SDK (platform 36, build-tools 36.0.0) and a JDK. Run `npm run apk`.
set -eu
SDK=${ANDROID_HOME:-$HOME/Library/Android/sdk}
BT=$SDK/build-tools/${BUILD_TOOLS:-36.0.0}
JAR=$SDK/platforms/${PLATFORM:-android-36}/android.jar
KS=android/release.jks
PASSFILE=android/keystore.pass
VERSION=$(node -p 'require("./package.json").version')

test -f dist/Ninth-Night-3D.html || { echo "Run npm run build first" >&2; exit 1; }
test -s "$KS" && test -s "$PASSFILE" || { echo "Restore the original signing files before building." >&2; exit 1; }
CODE=$(node scripts/version-code.mjs)
mkdir -p android/build
OUT=$(mktemp -d android/build/release.XXXXXX)
mkdir -p "$OUT/res/mipmap-xxxhdpi" "$OUT/assets" "$OUT/classes" "$OUT/dex"
cp dist/Ninth-Night-3D.html "$OUT/assets/index.html"
sips -s format png -c 560 560 src/game/face.webp --out "$OUT/face.png" >/dev/null
sips -z 192 192 "$OUT/face.png" --out "$OUT/res/mipmap-xxxhdpi/ic_launcher.png" >/dev/null

"$BT/aapt2" compile --dir "$OUT/res" -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/base.apk" -I "$JAR" --manifest android/AndroidManifest.xml \
  -R "$OUT/res.zip" -A "$OUT/assets" --min-sdk-version 24 --target-sdk-version 36 \
  --version-code "$CODE" --version-name "$VERSION"
javac --release 17 -nowarn -classpath "$JAR" -d "$OUT/classes" $(find android/src -name '*.java')
"$BT/d8" --release --min-api 24 --lib "$JAR" --output "$OUT/dex" $(find "$OUT/classes" -name '*.class')
cp "$OUT/base.apk" "$OUT/unsigned.apk"
(cd "$OUT/dex" && zip -q ../unsigned.apk classes.dex)
"$BT/zipalign" -f -p 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

"$BT/apksigner" sign --ks "$KS" --ks-pass "file:$PASSFILE" --out dist/ninth-night.apk "$OUT/aligned.apk"
"$BT/apksigner" verify dist/ninth-night.apk
echo "dist/ninth-night.apk $(du -h dist/ninth-night.apk | cut -f1)"
echo "versionName=$VERSION versionCode=$CODE"
if [ "${1:-}" = "--bundle" ]; then
  bundle() {
    if [ -n "${BUNDLETOOL_CP:-}" ]; then
      java -cp "$BUNDLETOOL_CP" com.android.tools.build.bundletool.BundleToolMain "$@"
    elif [ -n "${BUNDLETOOL_JAR:-}" ]; then
      java -jar "$BUNDLETOOL_JAR" "$@"
    else
      bundletool "$@"
    fi
  }
  "$BT/aapt2" convert --output-format proto "$OUT/base.apk" -o "$OUT/proto.apk"
  mkdir -p "$OUT/base/manifest" "$OUT/base/dex"
  unzip -q "$OUT/proto.apk" -d "$OUT/base"
  mv "$OUT/base/AndroidManifest.xml" "$OUT/base/manifest/"
  cp "$OUT/dex/classes.dex" "$OUT/base/dex/"
  (cd "$OUT/base" && zip -qr ../base.zip manifest dex res assets resources.pb)
  bundle build-bundle --modules="$OUT/base.zip" --output="$OUT/ninth-night.aab"
  jarsigner -keystore "$KS" -storepass:file "$PASSFILE" -signedjar dist/ninth-night.aab "$OUT/ninth-night.aab" ninth
  jarsigner -verify dist/ninth-night.aab
  bundle validate --bundle=dist/ninth-night.aab
fi
