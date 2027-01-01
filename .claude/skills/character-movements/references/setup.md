# Isolated engine setup

Only when authorized, clone the external engine outside the game. Use a new directory and pin the tested revision. The normal clone includes the optional library. Keep game builds independent of Python.

```sh
git clone https://github.com/Ajian-Motion/ajian-motion.git ajian-motion-6.5
cd ajian-motion-6.5
git checkout --detach f2fcfedcf6abe4a17a82ee0635134a606dac328e
uv venv --python 3.11 .venv
uv pip install --python .venv -r requirements.txt
```

Activate .venv with its platform-specific activation script or call its interpreter directly. Alternatively use Python 3.10 or 3.11 venv and pip. Check Node availability for reconstruction. Run python -X utf8 motion.py --list. Do not load an unlicensed mesh. For minimal installations keep movement, skills65, examples, runtime, model, viewer, licenses, docs and the native agent skill. Preset generation works without the Motions directory. Retrieve that directory only if needed for stored takes.
