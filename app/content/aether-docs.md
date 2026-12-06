<!--
  Aether theme documentation, shown at https://www.nazmulcodes.org/themes/aether/docs

  How to edit:
  - Write plain Markdown. Headings at level 2 (##) and 3 (###) appear in the table of contents.
  - Keep the {#id} at the end of a heading. It is the link anchor, and links from the theme
    and from other sites depend on it. Change the heading text freely, but not the id.
  - A line like [Screenshot: what it shows] becomes a gray placeholder box. Replace it with a
    normal image, ![Alt text](/assets/aether/file.webp), once you have the screenshot.
-->

## Getting started {#getting-started}

Aether is a Shopify Online Store 2.0 theme for health, wellness and supplement brands. Its look comes from the Supplement Facts panel: a heavy top bar, thin rows, names on the left and numbers on the right. The theme uses this "label system" wherever it shows product data.

This guide covers Aether version 1.0.0.

### Add Aether to your store {#add-the-theme}

1. In your Shopify admin, go to **Online Store > Themes**.
2. Open the Shopify Theme Store and search for "Aether".
3. Click **Try theme**. Shopify adds a copy of Aether to your theme library. Trying a theme is free and does not change your live store.

### Preview your store {#preview}

1. In **Online Store > Themes**, find Aether in your theme library.
2. Click **Customize** to open the theme editor. You see your own products and collections in the new theme.
3. Use the page menu at the top of the editor to check your homepage, a product page, a collection and the cart.

Nothing your customers see changes until you publish.

### Publish the theme {#publish}

You need to buy Aether before you can publish it. When you are ready:

1. In your theme library, open the **…** menu next to Aether.
2. Buy the theme if Shopify asks you to.
3. Choose **Publish**.

Your previous theme stays in your theme library, so you can switch back at any time.

### Choose a style preset {#presets}

Aether comes with four style presets: **Aether**, **Clinical**, **Botanical** and **Glow**. Each one sets the colors, fonts and overall feel of the theme.

To change the preset, open the theme editor and go to **Theme settings**. Choosing a different preset changes your theme settings, such as colors and fonts. If you have already made changes you want to keep, duplicate the theme first.

[Screenshot: Theme settings showing the four style presets]

## Theme settings {#theme-settings}

Theme settings apply to your whole store. To open them, go to **Online Store > Themes**, click **Customize**, then open **Theme settings** in the editor's sidebar.

### Logo and favicon {#settings-logo}

- **Logo:** upload your logo.
- **Logo width on desktop** and **Logo width on mobile:** set how wide the logo appears. Tall or square logos are limited by the header height, so they may look narrower than the width you set.
- **Favicon:** the small icon in the browser tab. It is shown at 32 x 32 pixels. A square PNG works best.

### Colors {#settings-colors}

- **Color schemes:** each scheme is a set of background, text and button colors. Sections and blocks let you pick which scheme to use, so you can change the look of one section without affecting the rest.
- **Status colors** are shared by every color scheme:
  - **Trust text and icons** and **Trust background:** used for lab-tested marks, subscription savings and in-stock messages.
  - **Caution text and icons** and **Caution background:** used for warnings, allergens and low stock.
  - **Error text:** used for error messages.

Keep a contrast of at least 4.5:1 between status colors and their backgrounds, so the text stays easy to read.

[Screenshot: Theme editor, color schemes]

### Typography {#settings-typography}

Aether uses three fonts:

- **Headings and labels:** headings, navigation, buttons and product data. You can change the **Heading size**.
- **Interface text:** prices, forms, menus and short text. You can change the **Text size**.
- **Long-form text:** product descriptions, ingredient stories, pages and blog articles.

### Layout {#settings-layout}

- **Page width:** how wide the content area can get on large screens.
- **Page margin on mobile:** the space at the left and right edges on phones. Margins grow on their own on larger screens.
- **Space between sections:** the vertical gap between sections on every page.

### Buttons and inputs {#settings-buttons}

- **Button corner radius:** how rounded the buttons are.
- **Input corner radius:** how rounded form fields are.

### Media {#settings-media}

- **Blend white photo backgrounds into tiles:** product photos on a white background sit on a tinted tile. Turn this off if your product photos have colored or lifestyle backgrounds.
- **Tile corner radius:** how rounded the photo tiles are.
- **Space around product photos:** the padding between a product photo and the edge of its tile.

### Cart {#settings-cart}

These settings control what happens when a customer adds a product, and what the cart shows. See [Cart](#cart) for details.

- **After adding to cart**
- **Cart drawer color scheme**
- **Show order note**
- **Show discount code field**
- **Free shipping minimum**
- **Products to suggest**

### Currency format {#settings-currency}

- **Show currency codes:** shows the currency code next to prices, for example $1.00 USD. Prices in the cart and at checkout always show currency codes.

### Social media {#settings-social}

Add the full web address of each account you want to show: Instagram, TikTok, YouTube, Facebook, Pinterest, X (Twitter) and Snapchat. Leave a field empty to hide that icon. The footer's **Brand** block shows these links when **Show social media links** is on.

## Homepage sections {#sections}

Sections are the building blocks of your pages. In the theme editor, click **Add section** to add one, and drag sections to change their order. Most sections have a **Color scheme** setting.

### Announcement bar {#section-announcement-bar}

A thin bar at the top of every page for short messages, such as a shipping offer. Add one **Announcement** block per message. Each block has **Text** and an optional **Link**.

### Label hero {#section-label-hero}

A large opening section built around one product. It shows the product photo on a tile next to a short label with real values.

Key settings:

- **Product:** the product to feature.
- **Image:** replaces the product photo. Use a packshot on white for the blended tile, or turn on **Fill the tile with the image** for photos with their own background.
- **Heading**, **Text** and up to two buttons.
- **Label:** turn on **Show label** and fill in **Serving size**, **Key ingredient**, **Dose** and **Servings per container**. If you leave **Servings per container** empty, the section uses the product's `servings:` tag. See [Product tags](#product-tags).

[Screenshot: Label hero section on the homepage]

### Image banner {#section-image-banner}

A full-width image with a heading, text and up to two buttons.

- **Image:** the main image.
- **Mobile image:** an optional separate image for phones. Use it when your desktop image does not crop well on a narrow screen.
- **Image height:** how tall the banner is.
- **Text panel color scheme:** the colors of the box behind the text.

### Image with text {#section-image-with-text}

An image next to a heading, text and a button. Choose the **Image style** and the **Image position on desktop**.

### Rich text {#section-rich-text}

A heading, text and a button with no image. Use it for a short statement or a transition between sections. **Alignment** sets left, center or right. Center works best for one short statement.

### Shop by goal {#section-shop-by-goal}

Round tiles that link to collections, such as Sleep, Energy or Focus. Add one **Goal** block per tile.

Each **Goal** block has:

- **Collection:** where the tile links to.
- **Label:** defaults to the collection title.
- **Short description:** defaults to the number of products in the collection.
- **Image:** shown in a circle. If empty, the tile uses the collection image, then the **Icon**.

### Featured collection {#section-featured-collection}

Shows products from one collection. Choose the **Collection**, how many **Products to show**, the **Columns on desktop** and the **Mobile layout**. You can also turn on **Show view all button** and **Show quick add**.

### Featured product {#section-featured-product}

Shows one product with its photos, price, options and buy buttons, so customers can buy without leaving the page. It uses the same blocks as the product page, plus a **Link to product page** block. See [Product page](#product-page).

### Ingredients {#section-ingredients}

Introduces the key ingredients of a product. Add one **Ingredient** block per ingredient, with an **Image** (shown in a circle), **Name**, **Form or source**, **Dose** and **Description**. The section can also show a **Label title**, a **Footnote** and a button.

### Routine builder {#section-routine-builder}

Lets customers add a whole routine to the cart in one click. The section shows the **Routine total** and the **Cost per day**.

1. Add the **Routine builder** section.
2. Add one **Product** block for each product in the routine.
3. In each block, choose the **Product**, the **Time of day** (Morning, Midday, Evening or None) and fill in **How to take it**.
4. Order the blocks by time. Products with the same time of day are grouped together.

The cost per day uses each product's `servings:` tag. See [Product tags](#product-tags).

[Screenshot: Routine builder with morning and evening products]

### Before and after {#section-before-after}

A slider that compares two images. Customers drag the handle to reveal more of either image. Set the **Before image**, **After image**, their labels and the **Starting position**. Use the **Disclaimer** field for any statement your market requires.

### Testimonials {#section-testimonials}

Customer quotes. Add one **Testimonial** block per quote, with the **Quote**, **Name**, **Detail** and **Rating**. A rating of 0 hides the stars. Use the **Disclaimer** field if your market requires one.

### Trust bar {#section-trust-bar}

A row of short trust points, such as "Third-party tested" or "Free shipping". Add one **Item** block per point, with an **Icon** (or a **Custom icon**), **Title** and **Text**.

- **Style:** **Strip** for a slim row, or **Cards** for separate boxes.
- **Mobile layout:** **Swipe**, **Two columns** or **List**.
- **Reduce spacing:** makes the section more compact.

### FAQ {#section-faq}

Questions and answers that open and close. Add one **Question** block per question.

Turn on **Add FAQ structured data** to help search engines like Google show your answers in search results. Use it on only one FAQ section per page.

### Email signup {#section-email-signup}

A form where customers subscribe to your emails. Signups are added to your customer list with the tag "newsletter".

### Contact form {#section-contact-form}

A form customers use to message you. Shopify emails the messages to you. The theme comes with a contact page template that already includes this section.

### Custom section {#section-custom}

An empty section you can fill with theme blocks, such as **Text** blocks and **Group** blocks. Use it to build a layout that the other sections don't cover.

### Apps {#section-apps}

A section that holds app blocks. Use it to place an app anywhere on a page. Turn on **Match page width** to line the app up with the rest of your content. See [Apps](#apps).

## Product page {#product-page}

To edit the product page, open the theme editor and choose **Products > Default product** from the page menu at the top.

[Screenshot: Product page in the theme editor with the block list open]

### Product page blocks {#product-blocks}

Add, remove and reorder these blocks in the **Product information** section:

| Block | What it does |
| --- | --- |
| Text | A line of text, such as a short claim. Choose a **Style**. |
| Title | The product title. Can show the vendor and a **Subtitle**. Connect the subtitle to a product metafield to show a different one on each product. |
| Price | The price, with the price per serving when **Servings per container** is set. Can show a taxes and shipping note. |
| Product rating | Stars from a product reviews app that uses Shopify's standard reviews metafields. |
| Variant picker | Product options as **Buttons** or a **Dropdown**. Options with color swatches always show as buttons. |
| Subscription options | One-time and subscribe prices. Shown when the product has selling plans. |
| Quantity selector | The quantity field, with quantity rules and a volume pricing table for B2B customers. |
| Buy buttons | Add to cart, dynamic checkout buttons and the gift card recipient form. |
| Stock status | In-stock and low-stock messages. Set the **Low stock threshold**. |
| Pickup availability | Shown when local pickup is turned on for a location that stocks the product. |
| Description | The product description. |
| Supplement facts | A Supplement Facts panel. See [the supplement facts panel](#supplement-facts). |
| Collapsible row | A row that opens and closes, such as "Shipping" or "How to use". Its content can come from a page. |
| Trust list | Short trust points with icons, one per line as `icon \| text`. |
| Complementary products | Products that go well with this one. Choose them with the Search & Discovery app. |
| Share | A share link. |
| Custom Liquid | Your own Liquid code. |

You can also add app blocks. See [Apps](#apps).

The **Product information** section also has settings for the photo gallery, image zoom, video looping, **Keep product information in view while scrolling** and **Show add to cart bar after scrolling**.

### The supplement facts panel {#supplement-facts}

The **Supplement facts** block shows a Supplement Facts panel, followed by other ingredients, directions and warnings.

**Step 1: add the block**

1. On the product page in the theme editor, click **Add block** in the **Product information** section.
2. Choose **Supplement facts**.
3. Under **Show as**, choose **Inline**, **Accordion** or **Side panel** (a drawer that slides in from the side).

**Step 2: fill in the fields**

- **Title:** leave empty to use "Supplement Facts".
- **Serving size:** for example "2 capsules".
- **Servings per container:** for example "30".
- **Ingredients:** the facts table. See the format below.
- **Footnote**, **Other ingredients**, **Directions** and **Warnings**.

**Step 3: write the ingredients**

Write one ingredient per line, in the format `Name | Amount | % Daily Value`:

```
Magnesium | 200 mg | 48%
Zinc | 10 mg | 91%
Proprietary blend
- Ashwagandha root extract | 300 mg | †
- L-theanine | 100 mg | †
```

- Start a line with `-` to indent it under the ingredient above.
- A line without `|` becomes a group heading, such as "Proprietary blend".

**Step 4: connect metafields, so each product has its own panel**

If you type values straight into the block, every product shows the same panel. To show different facts on each product, store them in product metafields and connect them:

1. In your Shopify admin, go to **Settings > Metafields and metaobjects > Products** and add a metafield definition for each field you need, for example "Serving size" and "Supplement facts". Use a multi-line text type for the ingredients.
2. Open a product in your admin and fill in its metafields.
3. Back in the theme editor, select the **Supplement facts** block. Next to a field, click the **Connect dynamic source** icon and pick the matching metafield.
4. Repeat for each field. Every field in this block can be connected.

[Screenshot: Supplement facts block with fields connected to metafields]

[Screenshot: Supplement facts panel on a product page]

### Subscriptions {#subscriptions}

Aether works with any app that uses Shopify selling plans, for example Shopify Subscriptions.

1. Install a subscriptions app and create a subscription plan for your products in the app.
2. On the product page in the theme editor, add the **Subscription options** block.
3. Optional: turn on **Select subscription by default**, and list the **Subscription benefits**, one per line.

The product page then shows the one-time price and the subscribe price. While the subscribe option is selected, the "Buy it now" button is hidden, because subscriptions go through the regular checkout.

[Screenshot: Subscription options on a product page]

### Quantity rules and volume pricing {#quantity-rules}

If you sell to businesses with Shopify B2B, you can set quantity rules (a minimum, a maximum and an increment) and volume pricing in a B2B catalog. The **Quantity selector** block shows these rules to B2B customers, along with a table of volume prices. Other customers see a normal quantity field.

## Product tags {#product-tags}

Aether reads two optional product tags. You don't need an app. Add tags on the product page in your Shopify admin, in the **Tags** field.

### goal: {#tag-goal}

Shows a goal chip on the product card, for example "Sleep".

- Tag: `goal:Sleep`
- If a product has more than one goal tag, the first one is used.

### servings: {#tag-servings}

Sets the number of servings per container.

- Tag: `servings:30`
- Used for the price per serving on product cards, in the **Label hero** and for the cost per day in the **Routine builder**.

On the product page itself, the price per serving comes from the **Servings per container** setting in the **Price** block. Connect it to a product metafield to set it per product.

## Collections, filters and search {#collections}

### Set up filters {#filters}

Filters on collection and search pages come from Shopify's free **Search & Discovery** app.

1. Install the Search & Discovery app from the Shopify App Store.
2. In the app, go to **Filters** and click **Add filter**.
3. Choose what to filter by, such as availability, price, product type, vendor, tags, or a variant option like flavor.
4. Save. The filter appears on your collection and search pages.

Aether supports list, swatch, true-or-false and price range filters.

In the theme editor, open a collection page and make sure **Enable filtering** is on in the **Collection** section. The **Search results** section has the same setting.

[Screenshot: Collection page with filters open]

### Sorting {#sorting}

Customers can sort products, for example by price or by newest. Turn on **Enable sorting** in the **Collection** or **Search results** section.

### Predictive search {#predictive-search}

When customers type in the search box, Aether suggests matching products, collections, pages and blog posts before they press Enter. There is nothing to set up.

## Cart {#cart}

### Cart types {#cart-types}

In **Theme settings > Cart**, the **After adding to cart** setting decides what customers see when they add a product:

- **Open the cart drawer:** the cart slides in from the side. Customers can check out or keep shopping. Choose its colors with **Cart drawer color scheme**.
- **Stay on the page and update the header cart:** customers stay where they are. A small pill confirms the product was added, and the cart in the header updates.
- **Go to the cart page:** customers go straight to the full cart page.

[Screenshot: Cart drawer]

### Free shipping bar {#free-shipping}

Enter an amount in **Free shipping minimum** to show a progress bar in the cart. It tells customers how much more they need to spend to get free shipping.

- Enter the amount in your store's default currency.
- The bar shows only when customers shop in that currency.
- Leave the field empty to hide the bar.

The bar is only a message. Set up the free shipping rate itself in your Shopify admin under **Settings > Shipping and delivery**.

### Order notes and discount codes {#notes-and-discounts}

- **Show order note:** lets customers add a note to their order, such as delivery instructions.
- **Show discount code field:** lets customers enter a discount code in the cart.
- **Products to suggest:** choose a collection to show up to 4 products when the cart is empty.

## Markets and languages {#markets}

### Country and language selectors {#selectors}

If you sell in more than one country or language, Aether shows selectors so customers can choose:

- **In the header:** the selectors appear in the menu panel when your store has more than one country or language.
- **In the footer:** turn on **Show country/region selector** and **Show language selector** in the **Footer** section.

Manage countries and currencies in **Settings > Markets**, and languages in **Settings > Languages**.

### Currency codes {#currency-codes}

If you sell in currencies that share a symbol, such as US and Canadian dollars, turn on **Show currency codes** in **Theme settings > Currency format**. Prices then show as $1.00 USD instead of $1.00.

### Right-to-left languages {#rtl}

Aether supports right-to-left languages such as Arabic and Hebrew. When a customer views your store in one of these languages, the layout flips automatically.

Aether also respects the "reduce motion" setting on your customers' devices and keeps animations to a minimum for them.

## Customer accounts, gift cards and the password page {#accounts-gift-cards}

### Customer accounts {#customer-accounts}

Aether works with both new customer accounts and classic customer accounts. Choose which one your store uses in **Settings > Customer accounts**. The **Header** section has a **Customer account menu** setting for the links customers see when signed in.

### Gift cards {#gift-cards}

- **Gift card page:** after buying a gift card, customers get a page with the code, a QR code and an **Add to Apple Wallet** button.
- **Send to someone else:** turn on **Show gift card recipient form** in the **Buy buttons** block. Customers can then enter a recipient, a message and a delivery date.

### Password page {#password-page}

While your store is password protected, visitors see the password page. Edit its message in **Online Store > Preferences > Password protection**. In the theme editor, you can turn on **Show email signup** to collect emails before launch.

## Apps {#apps}

Many Shopify apps add app blocks to your theme. In Aether, you can add app blocks to:

- the **Product information** section on the product page
- the **Featured product** section
- the **Footer**
- the **Apps** section, which you can place on any page

To add one, install the app, then in the theme editor click **Add block** in one of these places and choose the app's block. Apps that don't use blocks may need their own setup steps. Check the app's instructions.

## Updating the theme {#updating}

When a new version of Aether is released, Shopify shows a notice in **Online Store > Themes**.

- Updating adds a new copy of Aether to your theme library. Your published theme does not change until you publish the new copy.
- Changes you made in the theme editor, such as settings, sections and blocks, carry over to the new copy.
- Changes you made to the theme code do not carry over. You need to make them again in the new copy.

Before you edit the theme code, duplicate the theme: in your theme library, open the **…** menu next to Aether and choose **Duplicate**. This gives you a backup to go back to.

## FAQ and troubleshooting {#troubleshooting}

### Filters are not showing {#faq-filters}

- Check that the Search & Discovery app is installed and has at least one filter.
- In the theme editor, check that **Enable filtering** is on in the **Collection** section.
- A filter only appears when at least one product in the collection has a value for it.
- Shopify doesn't show filters on collections with a very large number of products. Split very large collections into smaller ones.

### Subscription options are missing {#faq-subscriptions}

- Check that the **Subscription options** block is on the product page.
- Check that the product is part of a subscription plan in your subscriptions app. The block only appears for products with selling plans.

### Price per serving is not showing {#faq-price-per-serving}

- On product cards, in the **Label hero** and in the **Routine builder**, add a `servings:` tag to the product, for example `servings:30`. Use a whole number with no spaces.
- On the product page, fill in **Servings per container** in the **Price** block, or connect it to a product metafield.

### Supplement facts are empty {#faq-supplement-facts}

- If you connected fields to metafields, open the product in your Shopify admin and check that its metafields have values.
- Check the **Ingredients** format: one ingredient per line, separated by `|`.
- The panel appears when at least one field has a value. In the theme editor, an empty block shows a note to help you find it.

### Still need help? {#more-help}

Contact Aether support from the [support page](/themes/aether/support). Include your store address and the page where the problem happens.

## Changelog {#changelog}

### 1.0.0 {#v1-0-0}

6 December 2026

- First release.
