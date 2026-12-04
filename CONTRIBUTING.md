# Contributing to Oply

Thank you for wanting to help. Pull requests and issues are welcome.

## Ground rules

- Tools must run entirely in the browser. Do not upload user data, call remote APIs, or add tracking.
- Do not add outbound links from the site.
- Keep new dependencies permissive (MIT, Apache-2.0, BSD, or similar) and record them in `THIRD_PARTY_LICENSES.txt`.
- Do not add personal names, emails, or private identifiers to the site.

## Local setup

```sh
python3 -m http.server 8000 --directory site
```

Open [http://localhost:8000/](http://localhost:8000/).

## Tests

```sh
npm install
npx playwright-core install chromium
npm test
```

Please run the tests before you open a pull request.
