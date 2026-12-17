# Veltrix Web Systems

A responsive four-page website for Veltrix Web Systems, founded by Chirag Sharma. The pages use plain HTML, CSS, and JavaScript; the AI chat uses a Vercel serverless function.
The supplied logo artwork is used unmodified from `assets/veltrix-logo.png`.

## Run locally

Open `index.html` in a browser, or serve this folder using any static web server for a visual preview. The published GitHub Pages site is static: appointment email can work after its key is configured, but AI replies require a host that supports Vercel-style functions.

## GitHub Pages deployment

The `Deploy Veltrix to GitHub Pages` workflow publishes the site from the project root whenever the Veltrix branch is updated. Its artifact intentionally omits `api/chat.js` and sets a static-host flag so the chatbot explains that AI requires a backend instead of posting to a missing endpoint.

## Connect the appointment form

1. Create a Web3Forms access key at [web3forms.com](https://web3forms.com/) and verify the inbox that should receive submissions. Use `chirag.sharma24009@gmail.com` as the recipient when setting up the key.
2. Set `window.WEB3FORMS_ACCESS_KEY` in `config.js` to the access key you received. The current value is intentionally empty; no key has been provided or committed.
3. Publish the updated site and submit a test appointment request.

Web3Forms access keys are used by the browser for static-site forms and are visible to visitors. Use the provider's public form key, never a private server credential. Until a valid key is configured, the form displays a setup message and provides the studio's email as an alternative; it does not claim that a request was sent.

## Enable the AI chat

The robot opens a real AI-backed chat served by `api/chat.js`. To enable replies:

1. Deploy the site to Vercel.
2. In the Vercel project's **Settings → Environment Variables**, add `OPENAI_API_KEY` for the environments you use. This key is read only by the serverless function; never put it in `config.js`, HTML, or other browser assets.
3. Optionally add `OPENAI_MODEL` to select a model. If omitted, the function uses `gpt-4.1-mini`.
4. Redeploy after setting or changing environment variables.

Without `OPENAI_API_KEY`, the chat endpoint returns a setup-required message and does not call OpenAI. Requests are restricted to bounded user/assistant chat history; the server adds Veltrix-specific guidance and does not accept client-supplied system instructions. GitHub Pages cannot run this endpoint; move the deployment to Vercel and add the environment variable to activate AI responses.

## Pages

- `index.html` — Home and services
- `about.html` — Studio and founder
- `appointment.html` — Appointment request form
- `reviews.html` — Review invitation (no fabricated testimonials)

The robot mascot waves its left hand on a seven-second cycle. Motion is suppressed when the visitor prefers reduced motion.