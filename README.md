# Oply

[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/oply-dev/oply/badge)](https://scorecard.dev/viewer/?uri=github.com/oply-dev/oply)

Oply is a set of free, private tools that run entirely in your browser. Nothing you enter is uploaded, and the site does no tracking.

Live site: [https://oply.dev](https://oply.dev)

![Oply home](docs/screenshot.png)

## 51 tools

- **Privacy (5):** Password generator, Hash generator, What my browser reveals, Temporary / local notes, Image EXIF viewer & stripper.
- **Images (3):** Image compressor & resizer, Simple whiteboard, Color picker & converter.
- **PDF (4):** PDF merge, PDF split & extract, Images to PDF, Image to text OCR.
- **Developer (12):** JSON formatter & validator, Base64 encoder / decoder, JWT decoder, Regex tester, UUID generator, URL encoder & parser, Unix timestamp converter, QR code generator, Cron expression explainer, chmod calculator, IPv4 subnet calculator, App alternatives finder.
- **Text (8):** Text diff, Markdown editor, Word & character counter, Case converter, Lorem ipsum generator, Sort & tidy lines, Slugify & text cleaner, Resume line checker.
- **Converters (5):** Unit converter, Number base converter, CSV ↔ JSON converter, Pay period calculator, Sun & Moon calculator.
- **Labs (11):** Load balancer lab, Cache lab, Consistent hashing lab, Tokenizer lab, TCP handshake lab, DNS resolution lab, Sorting race, Rate limiter lab, Raft election lab, Git branching lab, Bloom filter lab.
- **Motion (3):** Cubic-bezier easing designer, Tone generator, Breathing pacer.

The newest tools (the TCP, DNS, sorting, rate limiter, Raft, Git and Bloom filter labs and the Motion tools) are animated, with play, pause, step and speed controls where they simulate something. They respect your system's reduced-motion setting.

## Run locally

The site is static files. Serve the `site` directory with any static file server, for example:

```sh
python3 -m http.server 8000 --directory site
```

Then open [http://localhost:8000/](http://localhost:8000/).

## Tests

```sh
npm install
npx playwright-core install chromium
npm test
```

To test an already-running site, set `BASE_URL` (for example `BASE_URL=https://oply.dev npm test`).

## License

Oply's own code is [MIT](LICENSE), Copyright (c) 2026 Oply contributors. Bundled libraries and their licenses are listed in [THIRD_PARTY_LICENSES.txt](THIRD_PARTY_LICENSES.txt).

## Contributing

Contributions are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## Contact

Contact: [hello@oply.dev](mailto:hello@oply.dev)

Security reports: [sam@oply.dev](mailto:sam@oply.dev)
