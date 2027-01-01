# Amategeko y'Umuhanda: design guide and screen audit

State on 2026-12-29, branch `claude/amategeko-premium-design`. Styles: tokens at the top of `amategeko/styles.css`, everything else in `amategeko/theme.css`. Pictures: [amategeko-visuals.md](amategeko-visuals.md).

## One identity, four treatments

| Treatment | Screens | Rule |
|---|---|---|
| Photo | Welcome, login, registration, PIN, last introduction screen, home panel, some lesson covers, end of flashcards, certificate before it is earned | Text only on the dark part of the photo. A drawn road replaces a photo that fails. |
| Illustration | Signs, markings, moving diagrams, lessons, flashcards, introduction 1 to 3 | Real signs only, never redrawn or recoloured. One diagram, one rule. |
| Working | Practice, exam, result, progress, history, settings, teacher, printing | Plain surfaces, no photo, no movement during an exam. |
| Reading | Law library, reader, glossary, practical test pages | Page first, controls in one row, nothing decorative. |

- **Colours:** ink `#0f1c36` for frame and panels, blue `#1f4fd1` for actions, road-sign yellow `#f6b80c` for the one main action on dark or welcome screens, green and red only for right and wrong. Dark theme uses the same names.
- **Type:** Inter, saved in the app. 15 to 16 px text, 25 to 46 px titles, nothing in capitals.
- **Shape:** 10 px buttons and fields, 12 to 16 px cards, one-pixel borders instead of shadows, 44 px touch targets.
- **Icons:** one line set, `icons.js`.
- **Pieces to reuse:** `gate()`, `gateTop()`, `pinField()`, `gateGo()`, `gateErr()` for screens before the app; `emptyState()`, `ring()`, `trendChart()`, `lessonArt()`, `photo()`, `.bar`, `.links`, `.t-ico` inside it.
- **Movement:** 0.2 s fades, and the diagrams. Off when the device asks for less movement.

## Login layout

| Layout | Result |
|---|---|
| A. Photo beside the form (computer) | **Chosen.** The road stays visible, the form is calm. |
| B. Form floating on a full photo | Rejected: the form covers the road, and phones show almost none of it. |
| C. Photo strip above the form (phone) | **Chosen for phones and tablets.** The fields and button are visible without scrolling on login and PIN at 360 x 640. |

Accounts, PIN hashing, the five-try lock, licensing and the server calls were not changed. New: a show or hide button on PIN boxes, a language change that keeps what was typed, Enter to submit, one press at a time, errors tied to their field, and "Forgot your PIN?". There is still **no PIN reset** in the system, so that page says so.

## Screens

Every screen was compared before and after on a phone and a computer.

| Screen | Weakness before | Now |
|---|---|---|
| Welcome, login, PIN, registration, online login, teacher login and setup, school setup, new PIN, activation | Small white box on a blue page, no way back to the same screen after a language change | One photo frame, clear steps |
| PIN help | Missing | Honest list of what works |
| Introduction | Emoji and text | Signs, a sample question, a moving diagram, a road |
| Home | Loud gradient, many boxes | Next step and readiness on a road photo |
| Practice, exam, result, study | Mixed colours, crowded controls | One question card, focused exam bar, result by topic |
| Lessons, one lesson | Two small tiles; plain list | Cover pictures, progress, numbered points, what to do next |
| Signs, one sign | Small pictures | Large signs, similar signs, questions about the sign |
| Markings and lights | Small pictures with grey sides | Full-width pictures; speaker never covers the marking |
| Moving diagrams | Missing | Five scenes |
| Flashcards | Small card | Large card, progress, end page |
| Glossary | One long list | Search, letters, count, "not found" page |
| Law library, reader | Long details on every card | Search and filters, bookmarks, full screen, last page kept |
| Practical test | 32 pages with no way to jump | Page list; a whole page fits a computer window |
| Progress, history | Bars only | Readiness, exam trend with the pass mark, topics that open practice |
| Certificate | One grey line before it is earned | Best score against 12/20 and a way to start |
| Printing, settings | One narrow column | Side by side on computers, profile at the top |
| Teacher | List only | Four totals, then learners |
| Messages | One colour | Green for done, red for problems, longer on screen when long |

## Home page and bottom bar (2 January 2027)

Order: what a teacher gave, the exam panel, driving (Drive in Kigali and Busanza), three activities, the account reminder, the study plan, and the links. What can wait never stands above the exam panel: `People.home()` holds school tasks, `People.nudge()` holds reminders. The bottom bar on phones is Home, Drive, Practice, Exam and More; Play and learn is on the home page and in the menu. The page Drive in Kigali has its start button directly under the title.

## Width: phone, tablet, computer

Every screen fills the space it has, up to about 1,560px. Rules are at the end of `theme.css`.

| Width | Layout |
|---|---|
| Under 600px | One column |
| 600 to 1,099px | Cards in two or three columns; home puts the plan and the law notice side by side |
| 1,100px and up | Main part plus a side panel (`.split` and `.side`): practice, one lesson, flashcards, certificate. Two columns: exam start, result, study questions, glossary, progress, history. Practical test shows two pages |
| 1,500px and up | Settings in three columns, practical test in three pages, larger home banner |

Card grids use `auto-fit`, so a short list stretches instead of leaving a gap on the right. A question keeps a readable line length, so the exam screen still has quiet margins on a very wide monitor. A screen with little content still ends before the bottom of the window.

Checked on 2026-12-29: 20 screens in three languages at 13 widths from 360 to 2,560px (780 checks), looking for sideways scrolling and cut text. None found after the fixes.

## Checks

- 29 automatic tests, 0 failed (11 content and engine, 18 in a browser).
- Every main screen in three languages at 390 px, and the login screens at 360, 375, 414, 768, 1024 and 1440 px: nothing cut off or wider than the page.
- Login at 360 x 340, the space left by a phone keyboard: PIN box and button both visible.
- Automatic accessibility scan (WCAG 2.1 A and AA) of all main and login screens, light at phone width and dark at computer width: no problem reported. An automatic scan does not replace a person using a screen reader.
- Files saved on the first visit: about 840 KB before compression, content and font included. A photo adds 19 to 215 KB when first seen.

## Still open

1. A Kinyarwanda speaker should read the new texts.
2. The five diagrams need a road-law or driving specialist.
3. Not tried on a real low-cost phone.
4. PIN recovery needs a decision and a server change.
5. Diagrams still to draw, in small checked batches: turning, lane position, crossings, parking, following distance, blind spots, visibility.
6. A few sign pictures are scans of uneven quality (for example the hospital sign). They were kept as they are.
7. The practical test pages are pictures of text, so they cannot be translated or read aloud.

## Sideways phones, lists and waiting
- On a phone held sideways (height up to 520 px) practice and the exam put the answers beside the question, so both are seen at once. The choices of practice go under the question. Flashcards put the card beside its settings.
- Anything that opens and closes is at least 44 px high, and no text is under 12 px, except the letters drawn inside diagrams.
- On phones the cards of Play and learn and of the simulator leave out "not tried yet" and use a smaller picture. The text of a card is never cut.
- Drive in Kigali: vehicle, weather and traffic come right under the map. The places are folded, one line for each part of town.
- `gateWait()` shows "Please wait", and after four seconds says that the server is still being reached. The free server sleeps when nobody uses it.

## After an exam, and the first drives
- After an exam with mistakes, "What to do now" stands right under the result: the missed questions again, then the lesson and one activity of the topic that cost the most marks. Each mistake shows what the learner chose; its article is folded.
- In the first two free drives `lead()` shows one small line with the next thing to do until the vehicle moves, and lights up that control. The words are those of the demonstration (`tip` in `data/academy.json`). Missions have their own steps.

## First visit, signs and the list of answers
- The page loads `all.css`, `all.js` and `app.js`, made by `stamp.py`. Simulated connection of 1.6 Mbit/s with 300 ms delay and a four times slower processor: the first screen came after 24.9 s with 84 requests, now after 5.8 s with 14.
- If the content server does not answer within 2.5 s, the app opens with the free sample and takes in the full questions when they arrive.
- The list of signs shows the meaning beside every sign. "Learn the questions" keeps the articles folded.

## What a drive in Kigali fetches first

`ground3d.js` has one waiting line for models (`send`, `own`, `later`). When a drive in the city opens, the vehicle the learner sits in comes first: inside, outside, hands and their pictures. Other vehicles, people on foot and the well-known buildings are asked for when it is complete, or after 60 seconds. Simulated with 1.6 Mbit/s and 300 ms delay, compressed as on the live site, the vehicle was complete after 44 seconds; before it took 64. The map itself needs about 20 of these. `cars-app.test.js` watches the order.
