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

## Semantic HTML landmarks and screen reader announcements

| Landmark name | Semantic HTML element | Example screen reader announcement |
| --- | --- | --- |
| Banner | `<header>` | “Banner. UniAbuja Restaurant. Campus dining, made easy.” |
| Navigation | `<nav aria-label="Main navigation">` | “Main navigation. Home, link. Menu, link. Popular, link. Offers, link.” |
| Main content | `<main>` | “Main landmark. Delicious meals, just a few clicks away.” |
| Content section | `<section>` | “Featured meals, region. Jollof Rice, heading level 2.” |
| Menu item | `<article>` | “Jollof Rice, article. Rice and Pasta. One thousand eight hundred naira. Add to cart, button.” |
| Complementary content | `<aside aria-label="Shopping cart">` | “Shopping cart, complementary landmark. Your order. Jollof Rice, quantity 1.” |
| Content information | `<footer>` | “Content information. UniAbuja Restaurant. Menu, link. Offers, link. Contact us, link.” |

The `<section>` and `<article>` elements may appear more than once. A screen reader user can navigate between these landmarks to understand the page structure without moving through anonymous layout containers.
