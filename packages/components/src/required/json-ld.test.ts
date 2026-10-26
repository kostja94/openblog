import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { JsonLd } from "./json-ld";

describe("JSON-LD serialization", () => {
  it("preserves data without allowing author or article text to terminate the script", () => {
    const data = { "@type": "Person", name: '</script><script>alert("injected")</script>', description: "<Research> & evidence" };
    const html = renderToStaticMarkup(createElement(JsonLd, { data }));
    expect(html.match(/<script\b/g)).toHaveLength(1);
    expect(html.match(/<\/script>/g)).toHaveLength(1);
    const payload = html.match(/<script[^>]*>([\s\S]*)<\/script>/)![1];
    expect(JSON.parse(payload)).toEqual(data);
    expect(payload).not.toContain("<");
  });
});
