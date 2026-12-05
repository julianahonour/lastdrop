# LastDrop design system

The identity uses a perforated ticket with one reserved segment. The mark represents a portion of an existing pass. Pair it with the LastDrop wordmark in a strong sans. Use the forest tile on cream and the inverse cream tile on forest. Brand assets live in [public](../public), including the vector and raster mark, inverse SVG, favicon source and 1200 × 630 sharing artwork.

- Canvas `#f7f4ea`, forest `#183d30`, ink `#1b2921`, pale leaf `#d9e9a9`, cream `#f4e8cd`, amber `#e8bc72`.
- Use the editorial display serif stack for high-level headings and ticket balances, and the sans stack for inputs, supporting text and action labels. System fonts provide offline fallbacks.
- Keep page content within a 1,180 px reading container. Main regions use a 4 px spacing rhythm and collapse to one column below 760 px.
- The ten-day ticket uses a marked square for each used day and a numbered square for each available day. Preview selections appear in amber with a visible key and a live region announcing the remaining and recipient quantities.
- Wallet acknowledgements follow confirmation. The pass uses a brief opacity and translation transition and respects reduced motion.
- Use compact ticket geometry for the logo. Use plain-language text labels for navigation and wallet states.

CSS tokens and accessible states are implemented in [styles.css](../src/styles.css). The generated workspace image is a brand illustration. It depicts no participating merchant.

## Release assets

The existing perforated pass remains the icon and favicon. The wide [forest wordmark](../public/wordmark.svg) and [cream wordmark](../public/wordmark-light.svg) are editable SVG masters for light and dark surfaces. The 192 px and 512 px PNG exports share the original symbol proportions. The existing Open Graph and repository previews remain available. The [static video title plate](../brand/video-lockup.svg) is an original 1920 × 1080 brand asset that can serve as both bookends once video production is approved.

Use spacing around the mark at least as wide as the ticket's left stub. Forest represents retained access, amber marks selection, and pale green represents remaining or recipient days. Always pair these colors with text and numbers. Preview changes use a short stamp-color transition. Wallet confirmation remains receipt-gated.
