# AI Scam Shield

PromptWars 2026 project. Paste suspicious messages, offers, emails or website addresses to see a risk tier, the evidence behind it and practical next steps.

The text classifier uses smoothed word occurrence frequencies learned from a small set of synthetic scam and everyday messages. It combines its signals with explainable rules. Website mode checks URL structure, including misleading user information, encoded hostnames and shorteners. It does not connect to submitted sites. Analysis runs in the browser without an API key or storage.

Risk tiers are heuristic and can miss scams or flag legitimate content. The model has not been validated on a representative real-world dataset, and the tool does not check live website reputation or ownership.

## Run and test

- Run `python3 -m http.server 3000 --directory dist` and open `http://localhost:3000` for development.
- Run `node --test` for the scanner checks.
- Deploy the `dist` directory as a static site.
