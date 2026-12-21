# Contributing to MeloTutor

Thanks for helping make Swahili easier to learn and teach. All kinds of help are welcome: bug fixes, translations, docs, accessibility and small features.

## Getting started

1. Fork the repo and clone it.
2. MeloTutor is plain HTML, CSS and JavaScript with no build step. Serve the folder with any static server, for example `python3 -m http.server 8000`, and open `index.html`.
3. The app uses Supabase for auth and data. For anything that touches the database, create your own free Supabase project and point `config.js` at it. Do not use the production project.

## Ground rules

- **Open an issue first** for anything bigger than a small fix, so we agree on the approach.
- **Keep pull requests small** and focused on one change.
- **Match the existing style** (plain JS, no new frameworks or build tools without discussion).
- **Never commit secrets.** Only the public Supabase publishable key belongs in the repo. No service-role keys, passwords or personal data.
- **Test in a browser** on both mobile and desktop widths. Many of our users are on phones.

## Good first contributions

Look for issues labeled `good first issue`. Easy places to start:

- Fix typos and improve Kiswahili or English wording
- Add missing form validation messages
- Improve accessibility (labels, contrast, keyboard use)
- Add comments and documentation to the JS files

## Reporting bugs

Open an issue with what you did, what you expected, what happened, and your device and browser. Screenshots help.

## License

By contributing, you agree your work is released under the MIT License.
