#!/bin/bash
set -eu
cd "$(dirname "$0")"
t=$(mktemp -d)
trap 'rm -rf "$t"' EXIT
mkdir "$t/assets" "$t/classes"
python3 ../companion/build.py "$1" "$t/assets/index.html"
python3 - "$t/assets/index.html" <<'PY'
import sys,pathlib
p=pathlib.Path(sys.argv[1])
s=p.read_text()
i=s.index('<button id="calendar"')
j=s.index('</details>',i)
s=s[:i]+'''<button id="calendar">Set daily reminder</button> <button id="off">Turn off</button>
<p id="alarm" role="status"></p><p class="note">Android may delay alerts. A check-in reminder does not mean a lesson ran.</p>'''+s[j:]
i=s.index("$('calendar').onclick")
j=s.index('const vault=',i)
s=s[:i]+"""window.updateAlarm=()=>{$('alarm').textContent=LyraPhone.status()};
$('calendar').onclick=()=>{if($('clock').value){const [h,m]=$('clock').value.split(':').map(Number);LyraPhone.set(h*60+m)}};
$('off').onclick=()=>LyraPhone.set(-1);
updateAlarm();
}
"""+s[j:]
i=s.index("let a=document.createElement('a');a.download=")
j=s.index('\n };',i)
s=s[:i]+"LyraPhone.backup(original);"+s[j:]
s=s.replace('in this browser','in this app').replace(', which may treat each file separately','')
p.write_text(s)
PY
"$BT/aapt" package -f -M AndroidManifest.xml -S res -A "$t/assets" -I "$PLATFORM/android.jar" -J "$t" -F "$t/base.apk"
java -m jdk.compiler/com.sun.tools.javac.Main -source 8 -target 8 -bootclasspath "$PLATFORM/android.jar:$BT/core-lambda-stubs.jar" -d "$t/classes" *.java $(find "$t" -name R.java)
"$BT/d8" --min-api 26 --lib "$PLATFORM/android.jar" --output "$t" $(find "$t/classes" -name '*.class')
(cd "$t"; zip -q base.apk classes.dex)
"$BT/zipalign" -f 4 "$t/base.apk" "$t/aligned.apk"
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass env:LYRA_PASS --out "$2" "$t/aligned.apk"
"$BT/apksigner" verify --verbose "$2"
