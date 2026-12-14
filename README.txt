PACKAGE: Y3_L3_DS_EOS_V2

EOS Level 3 Data Science Assessment Package: The Query Console

The 18 questions, options, marked answers, option order, ILM names, rank points (4 / 6 / 10, total 120) and badge limits (Bronze 50%, Silver 70%, Gold 85%) are unchanged from Y3_L3_DS_EOS_V1. The start and end words are V1's.

Open index.html in a modern browser to run the offline assessment.


1. THE QUERY CONSOLE

The learner works at a data analyst's desk. The question is in a dark code editor, the answers are cards in a tray, and a console on the right runs the answer.

Answer     tap a card; it loads into the console
Order      for "arrange the steps" questions, drag a step up or down, or use its arrow buttons
Lock       press "Run"
Progress   a dashboard chart: one bar grows for every answer run
Breaks     when 6 bars are in, a trend line is drawn over the group and the stage is "charted": Store, then Query, then Shape

The stages follow the ILMs:
  Store  = Database Foundations, SQL Commands (questions 1-6)
  Query  = Filtering Data, Sorting and Limiting (7-12)
  Shape  = Grouping and Aggregation, Modifying Tables (13-18)
After question 18 the chart shows "Insight!".

SQL in the questions and answers (for example SELECT name FROM Students WHERE age > 10;) is shown as code, in a code font.


2. THE INTRO WALKTHROUGH

On the intro page a short walkthrough film shows how the game works, with captions and a voice. It has 7 parts, about 1.5 minutes in all: Intro, Read, Pick, Run, Order, Chart, Badge. The full script is in walkthrough-script.txt.

- The pictures are the real game screen, drawn by the game itself, so they always match it. No video file is needed.
- The voice is saved as audio files, one per part: audio/walk-1.wav ... audio/walk-7.wav (about 3.9 MB, 93 seconds). They were made with the Windows text-to-speech voice "Microsoft Hazel" (English, UK), so every learner hears the same voice, offline.
- The word being spoken is highlighted in the caption (timed by the length of the recording, so it is close but not exact).
- Browsers only allow sound after a click, so the film starts with a big Play button ("Watch how it works").
- Player bar: Play / Pause, the 7 parts (click one to jump to it) and a voice button. With Sound: Off or the voice off, the captions still play.
- The film stops when the learner presses "Open the console" (or "Continue") and pauses when Help opens.
- If an audio file is missing or cannot play, the browser reads that caption aloud (live text to speech).
- On short portrait screens the film picture gets smaller so the page does not scroll.


3. OTHER BEHAVIOUR

- A practice question comes first ("Pick any chart"). It is not marked.
- Help plays a looping film of the real screen: choose, change, run.
- Choose, change, then lock. Keys 1-3 pick an answer on true/false and 3-answer questions. Enter on the keyboard continues.
- Arrange questions start with the steps in the bank's order, as in V1. That order counts as an answer if the learner runs it unchanged (V1 does the same).
- Read first: answers appear after 5 seconds (one line) or 8 seconds (longer), as in V1. After 2 seconds the learner can press "I've read it" (new).
- Breaks after questions 6 and 12. A page refresh in the same tab resumes at the saved question (new). End clears the saved answers.
- Layouts for widescreen, 4:3 and portrait screens.
- The letters in the bank ("A.", "B)") are not shown, because the options are shuffled (in the same order as V1).
- Below 50% the badge is "Explorer" with its own picture. (V1 showed the Bronze picture.)


4. QUESTIONS TO REVIEW (left as they are)

- Questions 5 and 8 are almost the same: "Arrange the simplified steps for running an SQL (filtering) query", with nearly the same four steps and the same answer order.
- Arrange questions 5, 8, 11 and 14 put "Execute SELECT statement" (or "Select required data") before "Retrieve data from table" and before WHERE / ORDER BY / GROUP BY. This is a simple "write the query" order. A database actually reads the table (FROM) and filters (WHERE) before it picks columns (SELECT), so a strong learner could argue for a different order. Questions 5 and 8 say "simplified", which helps; 11 and 14 do not.
- Arrange answers are marked all-or-nothing, as in V1: one step out of place scores 0.


5. FILES

index.html             page structure
css/base.css           layout (same file as V3)
css/game.css           the look of this theme, plus the walkthrough player colours
js/bank.js             question bank and the words for the start and end pages (same as V3)
js/game.js             this theme: positions, drawings, words, sounds and the walkthrough script (GAME.walk)
js/app.js              assessment engine (same file as V3)
audio/walk-1..7.wav    the walkthrough voice, one file per part
audio/bgm.wav          background music from V1
walkthrough-script.txt the walkthrough script: what each part shows and says, with its audio file and length
tools/make-voice.ps1   makes the walkthrough voice files again (Windows only; not needed to run the assessment)
img/, fonts/           badges from V1, Explorer badge, logo, Nunito (SIL Open Font License)


6. CHANGING THE WALKTHROUGH VOICE

The caption text is the "say" line of each part in GAME.walk (js/game.js). The voice is the file named in its "audio" line.

To use your own recording (for example a voice-over artist):
  1. Record each part and save it over audio/walk-1.wav ... walk-7.wav, using the same names.
     MP3 also works: save it as audio/walk-1.mp3 and change "audio/walk-1.wav" to "audio/walk-1.mp3" in js/game.js.
  2. If the recording uses different words, change that part's "say" line so the caption matches.
  The film waits for each recording, so longer or shorter recordings are fine.

To change the words and keep the computer voice:
  1. Change the "say" lines in js/game.js.
  2. On a Windows PC, run this in the package folder to make the 7 audio files again:
       powershell -ExecutionPolicy Bypass -File tools\make-voice.ps1
     It overwrites audio/walk-1.wav ... walk-7.wav, so do not run it if you are using your own recordings.
