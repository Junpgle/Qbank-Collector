# Qbank Collector Privacy Policy

Effective and last updated: November 30, 2026. Maintainer: Junpgle, independent open-source project. This policy applies to Qbank Collector for Microsoft Edge. [Chinese version](PRIVACY.md) · [Terms of use](TERMS.md).

## Purpose and data handled

The extension organizes authorized, completed personal self-test results for review, export, or user-initiated handoff to Qbank. It is not affiliated with Microsoft, Chaoxing, Rain Classroom, or any school. Local features require no account.

When you explicitly select Extract Current Page, the extension temporarily reads visible text of the active web page to identify questions, choices, displayed correct answers, explanations and topics. Visible text may incidentally contain personal information. Review and remove it before saving or sharing. The current URL is used locally to derive a hashed source identifier; the original URL and session parameters are not retained or sent to Qbank. Hashing is not a guarantee of anonymity.

Course name, term, question records, deduplication preferences, pasted text and imported backups are processed locally as requested. The extension does not actively access password field values, cookies, browsing-history lists, location, payment details, cameras, microphones or platform backend APIs. It does not continuously monitor pages, include tracking SDKs, serve advertising or execute remotely hosted code.

## Storage and retention

Saved banks and settings remain in browser extension local storage until replaced, cleared or uninstalled. Unsaved previews are held in the popup and disappear when it closes. Raw page text is processed in memory. Pending handoff drafts are held in extension session storage; they are removed on handoff, cancellation or when processed after a two-minute expiry. Expired drafts cannot be delivered; remaining session data is cleared at the end of the browser session.

User-created JSON files remain wherever the user saves them. The extension does not independently encrypt local data or backups. Protect your browser profile and files. Qbank uses HTTPS.

## Sharing and control

The extension does not automatically send banks to the maintainer, sell or broker data, or use data for advertising. Local JSON export does not upload the bank. Only after your explicit confirmation and optional Qbank site permission does the extension hand the selected bank, course name, source description, questions, options, answers, explanations and chapters to session storage in a new Qbank tab. It does not send the original URL, source hash or account credentials.

Private import opens a preview; the user confirms saving a personal bank. Public contribution opens a separate draft; publication requires login, confirmation of sharing rights, an explicit submission on Qbank and review. The extension does not submit automatically. The Qbank tab's temporary draft is subject to its own clearing logic and browser session restoration. Visiting ordinary website or documentation links may expose standard web request information to the destination, but these links do not contain question data.

See [Qbank privacy policy](https://qbank.junpgle.me/#/privacy), [Qbank terms](https://qbank.junpgle.me/#/terms) and [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement) for those services.

## Permissions

- activeTab: temporary access to the active tab upon user invocation.
- scripting: run packaged text extraction and, only with consent, write the draft to the authorized Qbank tab.
- storage: store local question banks, preferences and pending session drafts.
- Optional https://qbank.junpgle.me/*: user-initiated handoff only; declining does not prevent local features.

Users can view, correct, export or clear their local banks and revoke Qbank site access under Backup and Bank Management or through Edge settings. Uninstalling removes extension storage and permissions. Revocation does not remove already saved or published website data; use Qbank's data controls for those records.

The extension is not specifically directed at children under 13. Minors must follow local law and guardian requirements. Do not provide personal data, credentials or unauthorized course material.

This policy will be updated when data practices change; required new consent will be obtained separately. For privacy and security inquiries contact the [maintainer](https://github.com/Junpgle). [Public issues](https://github.com/Junpgle/Qbank-Collector/issues) are for general feedback only; do not post private data there. Contact the maintainer for an appropriate private channel for sensitive requests.
