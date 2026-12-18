import { describeReferencePages } from "./cases.js";

describeReferencePages("AI Gateway reference pages", [
  {
    title: "latest version of a reference page has no dropdown",
    path: "/ai-gateway/ai-audit-log-reference/",
    robots: "follow,index",
    dropdown: "none",
  },
  {
    title: "previous major of a reference page canonicalizes to the latest and has no dropdown",
    path: "/ai-gateway/v1/ai-audit-log-reference/",
    robots: "nofollow,noindex",
    canonical: "/ai-gateway/ai-audit-log-reference/",
    dropdown: "none",
  },
]);
