![conforme: checks what Portuguese law asks websites to show](assets/banner.png)

# conforme

[Português](README.pt.md)

Portuguese law asks business websites to show specific things: a link to the electronic complaints book, a valid tax number, the cost of calling a listed phone number, and more. They are easy to forget and tedious to check by hand.

`conforme` reads a site's main pages and tells you what it found, what is missing and what a person should look at, with the law behind each point.

```bash
npx github:ruffknight/conforme example.pt --lang en
```

```
  https://example.pt/
  4 pages read, online shop detected

  ✗ Complaints book  DL 156/2005, art. 5.º-B, n.º 2
    There is no visible link to https://www.livroreclamacoes.pt.
  ✗ Cost of calls  DL 59/2021, art. 3.º (Lei 14/2023)
    210000000 appears on / without the cost. Add "Chamada para a rede fixa
    nacional", "Chamada para rede móvel nacional", "Chamada gratuita" or the
    price.
  ! EU ODR platform  Regulamento (UE) 2024/3228
    /termos still points to the ODR platform, which closed on 20 July 2025.
    Remove it.
  ✓ Company details  DL 7/2004, art. 10.º
    Tax number, email and address found.
```

It needs Node 20.17 or later.

## What it checks

| Topic | Looks for |
|---|---|
| Company details | Tax number with a valid check digit, email, address, registry details |
| Complaints book | A link to livroreclamacoes.pt on the home page |
| Alternative dispute resolution | A named body and its website |
| EU ODR platform | Leftover links to the platform that closed in July 2025 |
| Cost of calls | The wording the law sets, matched to the type of number |
| Privacy policy | That it exists, opens and covers the main points |
| Cookies and trackers | Known trackers in the code with no sign of a consent request |
| Pre-ticked boxes | Marketing consent that starts ticked |
| 14-day withdrawal | For shops: the right and its period |
| Accessibility | For shops: a reminder of the 2025 rules |

[Every rule, its source and its limits](docs/rules.md)

## Options

```
--shop / --no-shop   say whether it is an online shop (default: detect)
--no-consumers       the site never sells to consumers
--lang pt|en         language of the report (default: pt)
--markdown           print a Markdown report
--json               print JSON
--max-pages <n>      pages to read at most (default: 12)
--timeout <seconds>  limit per page (default: 15)
```

The exit code is 0 when nothing is missing, 1 when something is, and 2 when the site could not be checked, so it can run before a deploy.

From code:

```js
import { check } from "conforme";

const report = await check("https://example.pt", { lang: "en", shop: true });
console.log(report.summary); // { pass, fail, review, skip }
```

## What it cannot do

- **It is not legal advice.** A clean report is not proof that a site complies. It covers the points above and nothing else, and it checks that information is there, not that it is right.
- **It reads the HTML the server sends.** It does not run the page's JavaScript. When much of a site is built in the browser it says so, and marks items for review instead of calling them missing.
- **It does not see cookies set by scripts.** It reports trackers in the code, and you confirm the behaviour in a browser.
- **Some sites block automated visits**, and then there is no report.
- **Laws change.** Every report shows the date the rules were last reviewed and warns when that is more than 180 days ago.

## Contributing

Found a wrong result or a law that changed? [Open an issue](https://github.com/ruffknight/conforme/issues), and read [CONTRIBUTING.md](CONTRIBUTING.md) before changing a rule.

[MIT license](LICENSE)
