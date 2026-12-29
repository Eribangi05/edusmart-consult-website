# Amategeko y'Umuhanda web app

`amategeko/` is edited directly. It is no longer generated from the Windows app, and `build.py` stops before overwriting it.

After any change in `amategeko/`:

1. `python tools/amategeko/stamp.py` gives the files a new build id, so visitors get the new version at once.
2. `node --test tests/amategeko/engine.test.js` and `node --test tests/amategeko/browser.test.js` (the second needs `npm i playwright`).

`amategeko/engine.js` and `src/amgEngine.js` in the cloud server must be the same file. The full questions live in the cloud server
(`content-theory/`); `amategeko/data/` holds only the free sample.
