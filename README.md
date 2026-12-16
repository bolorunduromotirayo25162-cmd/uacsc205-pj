# Div soup rescue

## Main aim

A client’s page uses only `div` elements for the header, menu, content, and footer. This project rewrites that structure with meaningful semantic HTML elements so the page is easier to understand, navigate, and use with assistive technology.

## Semantic rewrite

- Use `<header>` for the page header and branding.
- Use `<nav>` for the main menu links.
- Use `<main>` for the primary page content.
- Use `<section>` for distinct content groups with headings.
- Use `<article>` for independent content items such as menu cards.
- Use `<aside>` for supporting content such as a shopping cart or related information.
- Use `<footer>` for footer content and secondary links.

## Landmarks a screen reader user would hear

A screen reader user can move through the page by landmark and hear:

1. **Banner** — the page header and site identity.
2. **Navigation** — the main menu links.
3. **Main** — the primary page content.
4. **Sections** — separately named content areas, such as featured meals, the menu, checkout, and contact information.
5. **Articles** — individual menu items or other self-contained content.
6. **Complementary** — supporting content such as the shopping cart.
7. **Content information** — the footer and its links.

This semantic structure replaces anonymous layout containers with landmarks that communicate the page’s purpose and hierarchy to screen reader users.
