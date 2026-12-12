# Getting started with Demand Check

This takes about 15 minutes the first time. After that, starting Demand Check is one double-click.

You'll do four things:

1. Install Node (free)
2. Get your own Claude API key
3. Download and start Demand Check
4. Run your first research

---

## 1. Install Node

Node is a free program Demand Check runs on.

1. Go to [nodejs.org](https://nodejs.org).
2. Click the **LTS** download button.
3. Open the file you downloaded and click through the installer like any other app.

Already have it? Skip ahead. Demand Check tells you if your version is too old.

---

## 2. Get your own Claude API key

Demand Check does its research with Claude, made by Anthropic. An **API key** is a private code that lets Demand Check use Claude on your behalf. You pay Anthropic directly for what you use. Demand Check itself is free, and its maker never sees your key or your bill.

**Before you start:** a Claude API account is separate from a claude.ai chat subscription. Even if you pay for claude.ai, you still need to do these steps.

1. **Create an account.** Go to [platform.claude.com](https://platform.claude.com) and sign up with Google or your email.
2. **Add credits.** Open the [Billing page](https://platform.claude.com/settings/billing), click **Buy credits**, and add a small amount to start, like $10. Credits are prepaid, so you can never be charged more than you've put in.
3. **Create the key.** Open the [API keys page](https://platform.claude.com/keys/api-keys) and click **Create key**. Give it a name you'll recognize, like "Demand Check".
4. **Copy the key right away.** It starts with `sk-ant-`. Anthropic shows it **only once**, so paste it somewhere safe, like your password manager. If you lose it, just create a new one.

**Keep your key private.** Anyone who has it can spend your credits. Don't email it, post it or share it. If it ever leaks, delete it on the API keys page and create a new one.

### What it costs

- Web search costs $10 per 1,000 searches, plus normal Claude usage for reading the results and writing the answer.
- Each research step runs up to 9 searches, which is about 9 cents for searching, plus the writing.
- You can see exactly what you've spent on the [Billing page](https://platform.claude.com/settings/billing).

---

## 3. Download and start Demand Check

**[⬇ Download Demand Check (zip)](https://github.com/kdanclark-tech/demand-check/archive/refs/heads/main.zip)**

### Mac

1. Open your Downloads folder and double-click the zip to unzip it.
2. Move the **demand-check-main** folder somewhere you'll keep it, like Documents. You can rename it to just **demand-check** if you like.
3. Double-click **Start Demand Check (Mac).command**.
4. **The first time only**, your Mac says it couldn't verify the file. This happens with any app that isn't sold through Apple.
   - Click **Done** (not Move to Trash).
   - Open **System Settings → Privacy & Security**.
   - Scroll down and click **Open Anyway** next to the message about Demand Check. Enter your password if asked.
5. A small black window opens, then your browser opens Demand Check.

### Windows

1. Right-click the zip and choose **Extract All**.
2. Move the **demand-check-main** folder somewhere you'll keep it, like Documents. You can rename it to just **demand-check** if you like.
3. Double-click **Start Demand Check (Windows).bat**.
4. **The first time only**, Windows may say "Windows protected your PC". Click **More info**, then **Run anyway**.
5. A small black window opens, then your browser opens Demand Check.

### Paste your key

The first time, Demand Check asks for your Claude API key. Paste it in and click **Save key**. You won't be asked again.

Your key is saved in a file called `.env` inside the Demand Check folder, on your computer only. It's only ever sent to Anthropic.

---

## 4. Run your first research

1. Type your product's name and describe it: what it is, who it's for, and what problem it solves. Or click one of the examples.
2. Click **Start research**. Each step takes a minute or two while it searches the web.
3. Read the score, the verdict, and especially **Where this could go wrong**.
4. Click **Continue** to move to the next step.

**Make it smarter about your product:**

- **Upload documents** like product summaries or pitch decks (PDF, Word or text). Demand Check keeps only facts about your product and leaves out opinions and competitor lists, so the research stays independent.
- **Chat** to correct mistakes or explain what makes your product different. Then click **Update all steps** to redo the research with what you said.

**Share what you found:** click **Save report as PDF** or **Download report file**.

---

## Every time after

Double-click the start file. Leave the small black window open while you use Demand Check, and close it when you're done. Your projects are saved automatically.

---

## If something goes wrong

| What you see | What to do |
|---|---|
| "Node isn't installed" | Install it (step 1), then double-click the start file again. |
| "Your API key was rejected" | Delete the `.env` file in the Demand Check folder and start again, then paste a fresh key. On a Mac, press **Cmd + Shift + .** in Finder to see hidden files. |
| A message about billing or credits | Add credits on the [Billing page](https://platform.claude.com/settings/billing). |
| "Web search is not enabled" | Turn it on in your [Console settings](https://platform.claude.com/settings/capabilities). |
| "Demand Check is already running" | It's open already. Go to http://localhost:4321 in your browser. |
| A step fails | Click it again. If it keeps failing, open `last-bad-answer.txt` in the folder to see why. |

Still stuck? [Open an issue on GitHub](https://github.com/kdanclark-tech/demand-check/issues) and describe what happened.
