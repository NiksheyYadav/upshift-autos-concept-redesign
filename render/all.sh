#!/usr/bin/env bash
# Usage: render/all.sh <python-with-bpy> <CarConcept.glb> <output dir>
set -e
PY=$1; GLB=$2; OUT=$3; HERE=$(cd "$(dirname "$0")" && pwd); mkdir -p "$OUT"
R() { [ -f "$OUT/$1" ] || nice -n 10 "$PY" "$HERE/scene.py" --glb "$GLB" --out "$OUT/$1" "${@:2}" >/dev/null 2>"$OUT/err.log"; echo "done $1"; }
R side.png --view side --w 1600 --h 600 --samples 48
for l in protect restyle newpaint drive; do
  v=front34; [ $l = drive ] && v=rear34
  R $l-l.png --look $l --view $v --w 1920 --h 1080 --samples 40
  R $l-p.png --look $l --view $v --portrait --w 900 --h 1480 --samples 40
done
R macro.png --view macro --w 1920 --h 1080 --samples 48
# Walk-round. First and last frames sit still on screen, so they get full quality; the last is the protect still.
O() { nice -n 10 "$PY" "$HERE/scene.py" --glb "$GLB" --view orbit "$@" >/dev/null 2>"$OUT/err.log"; echo "done orbit $*"; }
O --out "$OUT/ol-" --frames 63 --end 0 --w 1920 --h 1080 --samples 40
O --out "$OUT/op-" --frames 47 --end 0 --w 900 --h 1480 --samples 40 --portrait
cp "$OUT/protect-l.png" "$OUT/ol-062.png"; cp "$OUT/protect-p.png" "$OUT/op-046.png"
O --out "$OUT/op-" --frames 47 --start 1 --end 45 --w 648 --h 1066 --samples 14 --portrait
O --out "$OUT/ol-" --frames 63 --start 1 --end 61 --w 1280 --h 720 --samples 14
