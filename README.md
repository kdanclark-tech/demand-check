# Demand Check

**Find out if people want a product before you build it.**

Describe a product idea. Demand Check researches it the way a blunt cofounder would, using Claude with live web search. You get a score, a plain verdict and honest push-back at each of four steps.

![Demand Check researching a sample idea, tech help for seniors, scored 6 out of 10 on demand, with risks and findings](docs/screenshot.png)
<sub>Screenshot with sample results.</sub>

## What it does

1. **Understand the market.** Who buys this, what they use today, and who you're up against.
2. **Validate demand.** Real signs people want it, including Reddit threads and competing App Store apps with their ratings.
3. **Pick the first product.** The smallest version people would pay for, and what to charge.
4. **Run a smoke test.** Landing page copy, a small ad test, and the numbers that mean go or stop.

You can also:

- **Upload your product documents** (PDF, Word or text). Only facts about your product are kept. Your own opinions about the market and your competitor lists are left out, so the research stays independent.
- **Chat with it** to correct mistakes or explain what's different about your product, then update every step with one click.
- **Export a report** as a PDF or a web page file to share.

## Get started

**[⬇ Download Demand Check (zip)](https://github.com/kdanclark-tech/demand-check/archive/refs/heads/main.zip)**

You'll need two things, and the guide walks you through both:

- **Node**, a free program, from [nodejs.org](https://nodejs.org)
- **Your own Claude API key** from Anthropic. Demand Check is free; you pay Anthropic directly for the research you run, a few cents per step.

**👉 [Step-by-step setup guide](GETTING-STARTED.md)** covers Mac and Windows, getting your key, costs, and fixes for common problems. It takes about 15 minutes the first time.

<details>
<summary>Already set up with Node? Quick start</summary>

```
cd demand-check
node server.js
```

Then open http://localhost:4321 and paste your key.
</details>

## Where the data comes from

| Source | How |
|---|---|
| The web | Claude's live web search: competitors, prices, news, forums |
| Reddit | Claude searches reddit.com for recent threads. Reddit no longer lets personal tools connect directly, so upvote and comment counts aren't shown. |
| App Store | Apple's public search: competing apps, ratings and review counts |
| Google Trends, Kickstarter | One-click links for each search phrase so you can check them yourself |

Scores are judgment calls, not measurements. Check the sources before you act on them.

## Your data stays on your computer

- Your API key is saved in a `.env` file inside the folder. It's only ever sent to Anthropic.
- Your projects are saved in `projects.json` inside the folder.
- Nothing is sent anywhere else, and neither file is ever uploaded to GitHub.

## Help

See [If something goes wrong](GETTING-STARTED.md#if-something-goes-wrong), or [open an issue](https://github.com/kdanclark-tech/demand-check/issues).

## License

MIT © 2026 [K. Daniel Clark](https://www.linkedin.com/in/kdanclark). Free to use, change and share.
