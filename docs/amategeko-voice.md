# The voice of the app

Built on 31 December 2026. Everything the app says goes through one engine.

## What was wrong before
| Question | Finding |
|---|---|
| Technology | Only the voices of the phone or computer (browser speech). No recordings: `data/voice.json` was empty |
| Two separate systems | `speak()` in `app.js` for lessons, questions, signs, markings and words; `examiner.js` for the academy and the "Read aloud" button of the activities |
| Kinyarwanda | `speak()` never named a language, so **the phone's default voice, usually English, read Kinyarwanda**. The examiner did it correctly: a chime and the text |
| English and French | Read with the default voice too, so French could be read by an English voice |
| Choice, speed, pitch | None. Only the examiner had a volume |
| Pause, repeat | None, except repeating an examiner's instruction |
| Stopping | On leaving a page, yes. On closing a window or going to the next question, no |
| Long texts | One single block. Some browsers stop long blocks in the middle |
| Settings kept | Only the examiner's volume, on that device |

## Files
| File | What it does |
|---|---|
| `voice.js` | the engine: words, sentences, choice of voice, queue, pause, speed and pitch, fallback, cache, preferences |
| `voice-view.js`, `voice.css` | the small player and the page "Voice" (`go('voice')`) |
| `data/voice-words.json` | how written forms are spoken (units, signs, abbreviations). The text on the screen never changes |
| `data/voice.json`, `assets/voice/` | recorded voices, added with `tools/amategeko/voices.py`, and the three voices of C4IR Rwanda, made with `tools/amategeko/voice-texts.js` and `voice-make.py` |
| server: `src/amgVoice.js`, `src/routes/amgVoice.js`, `src/data/amg-voices.json` | natural voices from a provider, off until switched on |

The parts named in the brief: VoiceManager and SpeechQueue are `say`, `pause`, `resume`, `repeat`, `stop`; LanguageVoiceResolver is `order` and `auto`; VoiceFallbackManager is `next`; PronunciationDictionary is `spoken`; VoiceLibrary is `list`; VoiceSettings and VoicePreview are `voice-view.js`.

To read something in a new page: `act('speak', text)` on a button, or `VoiceView.read(text, 'lesson')`. Never call `speechSynthesis` yourself.

## Rules that must stay
1. A voice of another language never reads Kinyarwanda. Without a Kinyarwanda voice the learner is told to read.
2. A Kinyarwanda voice that no Kinyarwanda speaker has checked is offered with a warning and never chosen by itself.
3. The voice never changes in the middle of a text. If the connection is lost it waits.
4. A new text stops the old one. Leaving a page, closing a window and the next question stop it too.
5. Styles are shown only for voices that really have them. Voices of the phone have one.
6. Nothing plays when the settings open. Every spoken text is also on the screen.

## Which voice is used
The learner's choice for that language (the examiner may have another), then: a checked recording, a checked natural voice, and for English and French the best voice of the device. Preferences are kept on the device (`amg-voice`) and, when signed in, in the account as the record `prefs:voice`. A voice that another phone does not have falls back to the automatic one there.

## Providers compared on 31 December 2026
Read in the providers' own pages, **not heard**: no key was available.

| Provider | Kinyarwanda | Male and female | Styles | Price | Remarks |
|---|---|---|---|---|---|
| Google Gemini 3.8 Flash TTS | yes, listed by the [Gemini API](https://ai.google.dev/gemini-api/docs/generate-content/speech-generation) | 30 voices | yes, in words | [$1 per million text tokens, $18 per million sound tokens](https://cloud.google.com/text-to-speech/pricing) from 1 January 2027; 25 tokens a second | built in. The older [Cloud Text-to-Speech list](https://docs.cloud.google.com/text-to-speech/docs/gemini-tts) does not name Kinyarwanda |
| ElevenLabs v4 | yes, [listed](https://elevenlabs.io/docs/overview/models) | many voices | tags in the text | about [$0.08 per 1,000 characters](https://paywithlocus.com/guides/elevenlabs-api-pricing) (another website's figure) | worth hearing beside Gemini |
| Pindo (Rwanda) | yes, [Kinyarwanda only](https://docs.pindo.ai/docs/ai/tts) | not stated | speed only | not published | ask for price, voice and terms |
| Microsoft Azure | not found in the parts of the [language list](https://learn.microsoft.com/azure/ai-services/speech-service/language-support?tabs=tts) that could be read | | | | check again before ruling it out |
| [C4IR Rwanda and KiNLP](https://huggingface.co/C4IR-RW/kinya-flex-tts) | yes, made for Kinyarwanda | 2 female, 1 male | no | free, CC BY 4.0: credit them | **in the app**: see below |
| Digital Umuganda, Mbaza (open models) | yes | one [female voice](https://huggingface.co/DigitalUmuganda/KinyarwandaTTS_female_voice/tree/main), CC BY-SA | no | free, needs a computer to run | the [Mbaza model](https://huggingface.co/mbazaNLP/kinyarwanda-tts-model) reports 3 out of 5 and says tones are not always right |
| Voices of phones | we know of none on common phones | differs | no | free | good English and French on many phones |

**Recommendation:** record a Rwandan speaker for the examiner's lines; use a natural voice, once checked, for the long and changing texts; keep the phone's voices for English and French when there is no internet.

Our estimate for Gemini at 14 characters a second: about $0.03 for 1,000 characters, about $1.60 an hour of new speech. The 42 lines of the examiner cost less than $0.10 a voice. The default limit of 300,000 characters a month is at most about $10. What a learner hears again is not paid for again.

## The three voices of C4IR Rwanda
Sound files made beforehand, one for every sentence, in `assets/voice/c4ir-1` to `c4ir-3`. They need no server, no key and no payment, and a sentence that was heard once stays on the phone.

- **What they read:** the examiner, lessons, signs, markings, words, diagrams, the public questions with their explanations, and the fixed texts of the activities and simulations. A text is read only when every one of its sentences has a file.
- **What they do not read:** the full question bank. It is private, and this repository is public, so its sound must never be put here. It needs the server.
- **New or changed Kinyarwanda text:** `node tools/amategeko/voice-texts.js > texts.json`, then `python3 tools/amategeko/voice-make.py texts.json <code> <model>` (only the missing files are made), then `stamp.py`. The tests say which sentences are missing.
- **How a letter or number is said** is decided in `words()` of `voice-make.py`: B is "be", C is "se". A Kinyarwanda reader should confirm this.
- **Credit** is on the Voice page, in Settings and in `assets/voice/LICENSE`. It must stay.
- **Automatic check, not a listening test:** see "Listening test".

## Adding a recorded voice
1. `python3 tools/amategeko/voices.py script rw > lines.csv`: 42 lines, one file each.
2. A quiet room, the phone 20 cm away, one second of silence before and after. Calm and clear, as to one learner.
3. `python3 tools/amategeko/voices.py add rw <folder> --id aline --name "Aline" --gender f --made person`
4. Listening test below, then `voices.py checked aline`, then `stamp.py`.

Keep the speaker's written consent. Never record or imitate a real police officer as the examiner.

## Listening test
**Automatic check of the C4IR voices (31 December 2026).** A speech recogniser for Kinyarwanda (badrex/w2v-bert-2.0-kinyarwanda-asr) wrote down 6,266 of the 7,557 files, and its text was compared with ours. On average 5% of the letters differed. The 490 least clear files were made again and the best of six was kept; 97 files are still above 25%, nearly all of one or two words. This finds silence, whispering and lost words. It does not hear tone, length or naturalness, and it makes mistakes of its own, so it approves nothing.

**People:** on 31 December 2026 the owner listened to one sample of each C4IR voice and approved all three ("All of them are good"), so the app may choose them by itself. The table below has not been filled in for any voice. At least three people who speak the language from childhood, each alone, on a phone, without seeing the text first. Marks from 1 (bad) to 5 (as a careful person would say it). Approved: average 4 or more in every row, and no wrong word that changes the meaning.

| | Voice: | Listener 1 | Listener 2 | Listener 3 |
|---|---|---|---|---|
| Naturalness | Does it sound human? | | | |
| Pronunciation | Are the words right, with tone and length? | | | |
| Clarity | Understood the first time? | | | |
| Intonation | Do questions and orders sound like it? | | | |
| Rhythm | Are the pauses right? | | | |
| Language | No English or French habits? | | | |
| Technical words | feri, amburiyaje, vitesi, indangacyerekezo, ikinyabiziga | | | |
| Numbers and places | 50 km/h, 200 m, B.6; Nyabugogo, Kimihurura, Busanza | | | |
| Reliability | Did it always play? | | | |

A Kinyarwanda reader must also check the `rw` part of `voice-words.json`: "kilometero mirongo itanu ku isaha", "metero magana abiri". Only round tens and hundreds are written out, because they do not change with the noun. Other numbers are left to the voice.

## Tests
`tests/amategeko/voice.test.js` (no browser) and `voice-app.test.js` (the real app with stand-in voices). They prove what is asked for and when it stops, not how it sounds.

## Limits
- Tested in Chromium at phone, tablet and computer sizes. **Not on a real Android phone or iPhone.**
- On an iPhone recorded and natural voices may stay silent while the phone is on silent.
- "Pause" with a phone voice goes back to the start of the sentence: many phones cannot continue in the middle.
- Female or male is shown for a phone voice only when its name is known.
- Recorded and natural voices need internet the first time a text is heard.
- The connection to Gemini was tested with a stand-in only.
