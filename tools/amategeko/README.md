# Amategeko y'Umuhanda web app

`amategeko/` is edited directly. It is no longer generated from the Windows app, and `build.py` stops before overwriting it.

After any change in `amategeko/`:

1. `python tools/amategeko/stamp.py` gives the files a new build id, so visitors get the new version at once. It also writes
   `all.css` and `all.js` from the separate files (the lists `CSS` and `JS` in `stamp.py`, in the order in which they run). The page loads
   those two and `app.js`, so never edit them by hand, and add a new file to the list.
2. `node --test tests/amategeko/engine.test.js` and `node --test tests/amategeko/browser.test.js` (the second needs `npm i playwright`).

`amategeko/engine.js` and `src/amgEngine.js` in the cloud server must be the same file. The full questions live in the cloud server
(`content-theory/`); `amategeko/data/` holds only the free sample.

## Checking the content

`python3 tools/amategeko/check_content.py` checks the free sample; give it the server's `content-theory` folder for the full bank. It finds missing languages,
repeated ids, questions without exactly one right answer, missing pictures, articles on pages that do not exist and the same question with two different answers.
Errors stop the GitHub checks. Notes (`--list`) are the work list for reviewers: questions on hold, without an article, or asked twice. It never changes a file.

## Study plan, search and reports

`guide.js` puts into words what `engine.js` decides (`plan`, `topics`, `find`, `overview`). Every step of the plan must carry a reason from the learner's own record.
After an answer the app shows only what a source says: the article, the meaning of the signs involved, and the matching simulation. It never writes an explanation of its own.
