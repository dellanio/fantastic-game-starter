#!/bin/sh
# Prepares a cloud machine for a realistic Three.js game: Blender as a Python module and the free people library. Safe to run again.
B=${BLENDER_VENV:-$HOME/blender}; R=${ROCKETBOX:-$HOME/rocketbox}
# The bpy package leaves out the two bridges its glTF exporter needs for Draco and meshopt, and then exports uncompressed without failing.
# They come from the official build of the same version (390 MB, deleted after). Changing the bpy version? Change N, the folder and the checksum too.
bridges() {
  L="$B/lib/python3.13/site-packages/bpy/lib"; [ -f "$L/libbf_intern_draco_bridge.so" ] && [ -f "$L/libbf_intern_meshopt_bridge.so" ] && return
  T=$(mktemp -d); N=blender-5.3.1-linux-x64
  curl -sSfL --retry 3 -o "$T/b.tar.xz" "https://download.blender.org/release/Blender5.3/$N.tar.xz" &&
    echo "32949925325bb85ee4273ea4c05841aa7abad81c5549c1543409f6824bc182fe  $T/b.tar.xz" | sha256sum -c --quiet &&
    tar -xJf "$T/b.tar.xz" -C "$T" --occurrence=1 "$N/lib/libbf_intern_draco_bridge.so" "$N/lib/libbf_intern_meshopt_bridge.so" && cp "$T/$N"/lib/libbf_intern_*_bridge.so "$L/"
  rm -rf "$T"
}
( "$B/bin/python" -c 'import bpy, skimage' 2>/dev/null || { python3.13 -m venv "$B" && "$B/bin/pip" install -q --disable-pip-version-check bpy==5.3.1 scikit-image; }; bridges ) &
( [ -d "$R/.git" ] || GIT_LFS_SKIP_SMUDGE=1 git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/microsoft/microsoft-rocketbox "$R" ) &
wait
"$B/bin/python" -c 'import bpy; print("ok  Blender", bpy.app.version_string)' || echo "FAILED  Blender"
"$B/bin/python" -c 'import bpy, ctypes, os; [ctypes.CDLL(os.path.join(os.path.dirname(bpy.utils.resource_path("LOCAL")), "lib", f"libbf_intern_{n}_bridge.so")) for n in ("draco", "meshopt")]' 2>/dev/null && echo "ok  Draco and MeshOptimizer" || echo "FAILED  Draco and MeshOptimizer"
n=$(git -C "$R" ls-tree -r --name-only HEAD Assets/Avatars 2>/dev/null | grep -c 'Export/[^/]*[0-9]\.fbx$'); [ "$n" -gt 0 ] && echo "ok  Rocketbox, $n people" || echo "FAILED  Rocketbox"
for t in node ffmpeg git; do command -v $t >/dev/null && echo "ok  $t" || echo "MISSING  $t"; done
for h in api.polyhaven.com dl.polyhaven.org ambientcg.com download.blender.org; do
  c=$(curl -s -o /dev/null -m 15 -w '%{http_code}' "https://$h/"); [ "$c" != 000 ] && echo "ok  $h" || echo "BLOCKED  $h: allow it in the environment's network settings"
done
