# Visual QA

Playwright renders desktop 1440 × 900, tablet 768 × 1024, and mobile 390 × 844. Tests cover the visible landing hierarchy, keyboard skip link, range control, proof navigation, reduced-motion mode and horizontal overflow.

The first mobile capture exposed missing spaces between desktop-only line breaks. They were corrected with explicit spaces in the heading. The captures were adjusted to keep the skip link out of the presentation after verifying its focus. Disabled controls use explicit fill and text colors, and the forms retain visible labels throughout the journey.

[Desktop](../evidence/visual/landing-desktop.png) · [Tablet](../evidence/visual/landing-tablet.png) · [Mobile](../evidence/visual/landing-mobile.png)

The Chromium tests use the local rehearsal. Vendor wallet extensions and a publicly hosted ledger have not been tested. Hallmark source and browser results are recorded at the verified checkpoint. The formal two-reviewer Impeccable critique requires the requested permission. The visual checks above were completed independently of the formal critique.
