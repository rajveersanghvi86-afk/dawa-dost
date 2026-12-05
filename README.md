# 💊 Dawa Dost (दवा दोस्त)

**Your medicines, explained in your language.**
Entry for **SparkX National AI Challenge 2026 (Techfest, IIT Bombay)**, Senior category, Generative AI track, Theme S2 *HealGen: Accessible Healthcare*.

Take a photo of a prescription. Dawa Dost reads it with Google Gemini, explains every medicine in simple words in **12 languages** (Hindi, Marathi, Gujarati, Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, Odia, Urdu, English), reads it aloud, and makes a ☀️ 🌤️ 🌙 picture chart that anyone at home can follow.

## Why
Older patients often take several medicines a day from prescriptions written in English shorthand ("1-0-1, PC, x30d"). Family members translate from memory, and mistakes are easy. Dawa Dost makes the prescription understandable for the person who actually takes the medicine, without ever changing what the doctor wrote.

## How it works

| Step | Who does it |
|---|---|
| Hide the patient's name, phone and address on the photo | **User** (drag-to-mask on the device; only the masked image is sent) |
| Read the prescription into structured data (medicine, strength, 1-0-1 pattern, food, days) | **Gemini vision** |
| Flag anything unclear (missing strength, unreadable pattern) | **Gemini + our own rule check** (we flag missing fields even if the AI says "high confidence") |
| Build the pill chart and the doses shown | **Plain code**. Doses come only from the prescription. |
| Check for dangerous medicine clashes | **Fixed hand-written list** (`js/interactions.js`), not the AI |
| Explain each medicine in simple words, in the chosen language | **Gemini**. It is sent only medicine names, never doses or patient details. |
| Remove any dose the AI writes anyway | **Rule filter** (`stripDoseNumbers`) |
| Block "can I double my dose?" and crisis questions before the AI sees them | **Rule filter** (`checkQuestion`), with the Tele-MANAS 14416 and 112 helplines |

## Extra features
- **Photo quality check**: before anything is sent, Dawa Dost measures sharpness and brightness and warns if the photo is blurry, dark or too small.
- **Fix a misread medicine**: every medicine has a ✏️ Fix button. The person, not the AI, has the final say. After a fix, the clash check and the chart run again.
- **Calendar reminders**: one tap makes a calendar file with a daily alarm for each time of day, in the chosen language. It works with Google Calendar and iPhone Calendar.
- **Share on WhatsApp**: sends the chart as text in the chosen language, with no patient details.
- **Install as an app**: works offline once installed.

All safety rules have live tests on the **Safety** page (`safety.html`). They run in the browser with no AI and no internet.

## Install on your phone
Open the live app and tap **Install app** (Android/Chrome), or in Safari tap **Share → Add to Home Screen** (iPhone). Once installed, it opens without internet; reading a new prescription with Gemini still needs internet.

## Modes
- **Gemini AI mode**: paste a free key from [Google AI Studio](https://aistudio.google.com/app/apikey). It is stored only in your browser.
- **Basic mode** (no key): reads printed prescriptions on the device with Tesseract OCR. Results are labelled "Basic mode". There are no AI explanations.

## Run it
```bash
python -m http.server 3000
# open http://localhost:3000
```
It is a static site, so it also works on GitHub Pages. It needs a local server (not `file://`) because it uses ES modules.

## Files
```
index.html     landing page
scan.html      key + language, upload or sample, privacy mask, reading
result.html    medicine cards, warnings, pill chart, read aloud, print, Ask box
safety.html    live safety tests + "try it yourself"
history.html   saved results (this browser only, no images)
js/gemini.js       Gemini calls and prompts (model fallback list)
js/guard.js        safety rules: crisis, dose-change, dose filter, privacy filter
js/interactions.js medicine clash rules
js/schedule.js     pill chart
js/redact.js       privacy mask
js/basicOcr.js     Basic mode (Tesseract OCR, on device)
js/i18n.js         labels in 12 languages
samples/           fictional prescriptions for demos
```

## Limits (honest list)
- Not a medical device and not medical advice. Always follow your doctor and pharmacist.
- Handwriting reading depends on Gemini and can be wrong. That is why unclear parts are highlighted and the user is asked to confirm with a pharmacist.
- The clash list is small (13 well-known pairs) and does not replace a pharmacist's check.
- Read-aloud uses the voices installed on the device. Not every phone has a voice for every language (Marathi falls back to Hindi).
- Chart labels and safety messages in the 8 newest languages (Bengali, Tamil, Telugu, Kannada, Malayalam, Punjabi, Odia, Urdu) still need review by native speakers. Crisis messages also show the English version underneath.
- The Gemini key sits in the browser. This is fine for a demo; a real launch would move calls to a small server.

## Links
- Live app: https://rajveersanghvi86-afk.github.io/dawa-dost/
- Code: https://github.com/rajveersanghvi86-afk/dawa-dost
- Built by Rajveer Sanghvi, Grade 9, Garodia International Centre for Learning, Mumbai

## Credits
Google Gemini (reading and explanations), Tesseract.js (Basic mode OCR). Built with help from Claude (Anthropic) as an AI coding assistant.

MIT License.
