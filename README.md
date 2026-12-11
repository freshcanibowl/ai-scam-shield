# AI Scam Shield

A PromptWars 2026 tool for checking suspicious messages, offers, email and links. It shows the signals behind a risk tier and offers safer next steps.

[Public demo on Vercel](https://ai-scam-shield-kappa-woad.vercel.app/) · [39-second YouTube walkthrough](https://youtu.be/XPOGaibomDI)

The public demo runs the local scanner. The optional FastAPI service requires a server-side OpenAI key. The Supabase schema in `supabase/schema.sql` defines a private knowledge base with separate tables for pending reports and reviewed scam patterns. The live scanner does not yet query this database.

## Architecture

```mermaid
flowchart LR
    A[Submitted content] --> B[Browser classifier and URL rules]
    B --> C[Local risk tier, evidence and guidance]
    C --> D[Optional editable redaction preview]
    D -->|Explicit approval| E[Same-origin FastAPI endpoint]
    E --> F[OpenAI, structured assessment]
    F --> G[Schema and verbatim evidence checks]
    G --> H[Separate cloud assessment]
    E -->|Unavailable| C
    G -->|Invalid output| C
```

Plain HTML, CSS and JavaScript run the local scanner. FastAPI serves the same UI and optionally calls OpenAI using a server-side key. JSON separates submitted evidence from the system instructions, the model has no tools, and FastAPI validates returned fields and quotes. Cloud output appears alongside the local assessment so it cannot overwrite it.

## Run

```sh
python -m pip install -r requirements.txt
uvicorn main:app --port 3000
```

Open `http://localhost:3000`. When the server is configured with an OpenAI key, users can review and explicitly send an editable redacted copy for deeper analysis. The static `dist` directory also runs on a static host using local analysis.

Run `node --test` and `python -m unittest test_api` to check the scanner and API. The API tests mock the model provider.

## Demo and limits

Try bank KYC impersonation, customs extortion, UPI task fraud or the verdict manipulation example. The latter combines a credential request with text that tries to instruct the analyzer.

The local classifier learns word frequencies from a small synthetic corpus and has no representative accuracy benchmark. Website checks inspect address structure with no network access to submitted URLs. Redaction is best effort. The app does not persist submissions, and data sent for cloud analysis is subject to the provider’s data policies. Prompt separation and validation reduce injection risk, while model interpretations can still be wrong.
