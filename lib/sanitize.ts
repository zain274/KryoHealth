import sanitizeHtml from "sanitize-html";
/** Admin-authored CMS/blog HTML is sanitized again on render (defence in depth against stored XSS). */
export const clean = (html: string) => sanitizeHtml(html, {
  allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "h1", "h2", "h3", "figure", "figcaption"],
  allowedAttributes: { a: ["href", "name", "target", "rel"], img: ["src", "alt", "width", "height"] },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  transformTags: { a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }) },
});
