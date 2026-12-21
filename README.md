# logseq-mermaid-plugin

This fork is based on upstream commit [`07c7471`](https://github.com/benjypng/logseq-mermaid-plugin/blob/07c7471b2722fbe511a385088bdf6642eb6578df/README.md). See the upstream README at that commit for the original plugin's features and usage.

## Changes in this fork

- Diagrams render only after you click the render button. The button follows Logseq's interface language.
- The plugin reads Mermaid source from Logseq DB code blocks and preserves line breaks and indentation for diagrams such as mindmaps.
- Clicking a rendered thumbnail opens the SVG in the full-window PhotoSwipe viewer used by Logseq's image attachments, with zoom, pan, and Esc to close. The viewer has no dedicated PNG or SVG export buttons.

Verified on Logseq DB 2.0.4.
