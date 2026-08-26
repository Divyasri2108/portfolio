# Divyasri — Portfolio

Personal portfolio site. Plain HTML, CSS, and JavaScript — no framework, no
build step, no dependencies to install.

## Files

| File | What it is |
|---|---|
| `index.html` | All page content. Every editable block is marked with an `EDIT` comment. |
| `style.css` | All styling, organised into numbered sections. |
| `script.js` | The motion system — scroll reveals, preloader, custom cursor, contact form. |
| `portrait-*.webp` / `.jpg` | Optimised portrait, served responsively via `<picture>`. |
| `resume.pdf` | Linked from the Resume button. |

## Running it locally

No install step. Either open `index.html` directly in a browser, or — better,
because the contact form and fonts behave more realistically — use the VS Code
**Live Server** extension and open <http://127.0.0.1:5500>.

## Editing the content

Open `index.html` and search for `EDIT` to find every editable block. To add a
project, a skill column, or an accomplishment, copy a whole existing block and
change the words. Don't type the `01 / 02 / 03` numbers on the project rows —
CSS generates those, so they renumber themselves.

Search for `CHECK` to find placeholders that still need confirming.

## Contact form

Submissions go through [Web3Forms](https://web3forms.com). The form needs an
access key: request one with your email at web3forms.com, then replace
`PASTE_YOUR_ACCESS_KEY_HERE` in `index.html`.

The key is public by design — it only permits sending mail to the address you
verified, so it is safe in a public repository.

## Deploying

Static site, so no build configuration is required — leave the build command
and publish/output directory empty on any host.

Deployed on **Netlify** at <https://adivyasri-portfolio.netlify.app>.

To update it, push to the connected repository and Netlify rebuilds on its
own. If the site is set up as a manual deploy instead, drag this folder onto
the **Deploys** tab — but move `divyasri.jpeg` and `divya.jpg` out first,
because `.gitignore` does not apply to drag-and-drop and those 3.2 MB of
unused originals would be uploaded along with everything else.

## Accessibility

The whole motion system is disabled when the visitor has
`prefers-reduced-motion` set, and the page renders fully without JavaScript.
