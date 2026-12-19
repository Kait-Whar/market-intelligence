# Market intelligence: AI-assisted market research for product marketers

**A research workspace that turns a rough idea into a sourced market research report, ready to export as a Word document or an executive slide deck.**

### [Try the live demo →](https://Kait-Whar.github.io/market-intelligence/)
*No install or login. A sample report loads on your first visit. To generate new reports, paste your own Anthropic API key under Sources.*

[![The report view: competitor categories and a positioning chart](docs/preview.png)](https://Kait-Whar.github.io/market-intelligence/)

## The problem

Product marketers research new initiatives all the time: a new module, a new buyer, a new region, an AI feature. The work is always the same. Size the market, map the players, find the customer problems, check what analysts say, and turn it into slides for leadership.

It usually takes days of tabs and copy-paste, and the result is hard to trust. Sources go missing, numbers come from memory, and nobody notices that a competitor shut down six months ago.

## What the prototype demonstrates

| Feature | Product decision behind it |
|---|---|
| **One required field.** Only "What are you exploring?" must be filled in; anything left blank becomes a question the research answers | PMMs often start before the scope is clear. The tool should help define the initiative, not demand a finished brief |
| **Briefing types** (market scan, new product, new buyer, market entry, AI feature, competitive deep-dive, pricing) each set their own report sections, editable in settings | Different questions need different reports. A pricing change doesn't need a TAM slide |
| **Three points of view:** your company, an independent study or an advisory client | The same research reads differently for a vendor, an analyst or a consultant, so wording and recommendations change with it |
| **Eight source categories**, from regulators and standards bodies to social networks, with a source mix per section | Market research is only as good as its sources. Showing the mix makes thin coverage visible |
| **Company status check:** every named company is checked for shutdowns, acquisitions and renames before the conclusions are written | Stale facts are the most common and most embarrassing research error |
| **Corrections** that override sources and redo only the affected sections | The researcher stays in charge. When they know better, the report should follow |
| **Exports:** an executive slide deck with sources in the speaker notes, a Word document and Markdown | Research is only useful once it's in the format the meeting uses |

## How I scoped it

**In v1:** web research through the Anthropic API, company profiles, configurable briefing types and sources, charts, slide and Word export, browser storage.

**Cut on purpose:** internal sources such as CRM, analyst subscriptions and call recordings are shown but not connected. They're the obvious next step, but they need real integrations and permissions. **No backend:** everything stays in the visitor's browser, which keeps the demo free to host and private by default.

## Run it locally

```bash
git clone https://github.com/Kait-Whar/market-intelligence.git
cd market-intelligence
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy to GitHub Pages

1. Push this folder to a new public repository.
2. In the repository, open **Settings → Pages**, choose **Deploy from a branch**, then select `main` and `/ (root)`.
3. After a minute the site is live at `https://Kait-Whar.github.io/market-intelligence/`.

## Using your own API key

Generating reports calls the Anthropic Messages API directly from the browser:

- The key is stored in your browser's local storage and sent only to `api.anthropic.com`. Never commit a key to this repository.
- Web search must be enabled for your API organization in the Anthropic Console. Without it, sections are written without live sources and are flagged "Not web-verified".
- Each full report makes one request per section, plus one for the status check.

## How it's built

A static site: no build step, no framework, no server.

- [`index.html`](index.html): the whole app, including UI, research prompts, report rendering, charts (hand-drawn SVG) and the Word and PowerPoint export
- [`runtime.js`](runtime.js): the browser runtime, covering Anthropic API calls with web search, localStorage persistence and file downloads
- [`demo-data.js`](demo-data.js): the sample report and the example company profile shown on first visit
- Libraries from public CDNs: [marked](https://marked.js.org), [DOMPurify](https://github.com/cure53/DOMPurify), [PptxGenJS](https://gitbrent.github.io/PptxGenJS/) and [docx](https://docx.js.org)

The same `index.html` also runs as a Claude artifact. There it uses Claude's built-in runtime instead of `runtime.js`.

| | |
|---|---|
| ![The research brief](docs/brief.png) | ![A market overview section](docs/report.png) |

![The exported slide deck](docs/deck.png)

---

*A portfolio prototype. The sample report's figures are illustrative, written to show the format, not research. Google Workspace appears only as example text in empty fields.*
