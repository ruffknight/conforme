# Contributing

## Reporting a wrong result

Give the address of the site, the line of the report that is wrong and what is really on the page. If the site is not yours, please do not add comments about the business.

## Changing a rule

1. Read the law at its source and link to that text in `src/checks.js`. A blog post or a summary is not enough.
2. Update `docs/rules.md` with what the article says, where you read it and what the check cannot see.
3. Add wording in both languages in `src/messages.js`.
4. Add a test for a site that passes and one that does not. Use invented companies.

A check may only answer `fail` when the page was read in full and the item is required without conditions. When it depends on facts the page does not show, answer `review`.

## Reviewing the laws

`RULES_REVIEWED` in `src/checks.js` is a promise that someone read every source on that day. Change it only after doing so. A monthly job opens an issue when the review is getting old.

## Running the tests

```bash
npm install
npm test
```

The tests use local servers and never touch the internet.
