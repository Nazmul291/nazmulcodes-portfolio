// Starter file offered on the Markdown guide page. It uses every block type once.

export const BLOG_MARKDOWN_TEMPLATE = `---
title: "Your post title"
slug: "your-post-title"
excerpt: "One or two sentences that sum up the post. Shown on blog cards and in search results."
category: "Shopify & E-Commerce"
tags: ["Shopify", "Performance"]
readTime: "6 min read"
coverImage: "https://media.nazmulcodes.org/blog/your-cover.webp"
published: false
---

Start with a short introduction. Each paragraph is separated by an empty line and becomes one Paragraph block.

This is a second paragraph. You can use **bold**, *italic*, \`inline code\` and [links](https://www.nazmulcodes.org/blog) inside any text.

## A section heading (H2)

Use ## for main sections and ### for smaller ones. # and #### also work.

### A smaller heading (H3)

- A bullet list item
- Another item
- A third item

1. An ordered list item
2. The next step
3. The last step

![Describe the image for screen readers](https://media.nazmulcodes.org/blog/example.webp "Optional caption shown under the image")

![An image placeholder: upload the image later in the editor]()

[Video title for screen readers](https://www.youtube.com/watch?v=YOUR_VIDEO1 "Optional caption shown under the video")

> [!TIP]
> A Pro Tip callout. Use [!NOTE] for a Note callout and [!WARNING] for a Warning callout.

> [!NOTE]
> A Note callout.

> [!WARNING]
> A Warning callout.

\`\`\`liquid title="sections/example.liquid"
{% for product in collection.products %}
  {{ product.title }}
{% endfor %}
\`\`\`

| Plan | Price | Best for |
| --- | --- | --- |
| Basic | $39 | New stores |
| Shopify | $105 | Growing stores |
| Advanced | $399 | High volume |

Table: An optional table caption

## Conclusion

Wrap up the post with a final paragraph.
`;
