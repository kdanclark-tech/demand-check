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

## Is it safe?

You shouldn't have to take anyone's word for it, so here's exactly what Demand Check does, and how to check it yourself.

**What it does**

- **Runs only on your computer.** It opens a page at `localhost`, which only your own computer can reach. Nobody else on your network or the internet can open it.
- **Connects to only two services:** Anthropic (to run the research with Claude) and Apple's public App Store search (to find competing apps). The page also loads its font from Google Fonts. Links such as Google Trends open only when you click them.
- **Only touches its own folder.** It saves three files inside the Demand Check folder: `.env` (your API key), `projects.json` (your research) and `last-bad-answer.txt` (error details). It never reads or changes anything else on your computer. Documents you upload are read only when you pick them, and only the product facts taken from them are saved.
- **Installs nothing.** There are no add-on packages, no installer and nothing left running in the background. Close the black window and it's fully stopped. Delete the folder and it's gone.

**Your key and your research stay with you**

Your API key is only ever sent to Anthropic. Your projects never leave your computer except as research questions sent to Claude. Neither file is uploaded to GitHub.

**Check it yourself**

All of the code is in two files: [`server.js`](server.js) and [`public/index.html`](public/index.html). You can read them here, or paste them into Claude or another AI and ask: *"Does this code do anything harmful, or send my data anywhere other than Anthropic and Apple?"*

Found a problem? Please [open an issue](https://github.com/kdanclark-tech/demand-check/issues).

## Help

See [If something goes wrong](GETTING-STARTED.md#if-something-goes-wrong), or [open an issue](https://github.com/kdanclark-tech/demand-check/issues).

## License

MIT © 2026 [K. Daniel Clark](https://www.linkedin.com/in/kdanclark). Free to use, change and share.
