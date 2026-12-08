import { describeReferencePages } from "./cases.js";

describeReferencePages("Event Gateway reference pages", [
  {
    title: "policy reference page lists only itself",
    path: "/event-gateway/policies/schema-validation-consume/reference/",
    robots: "follow,index",
    dropdown: ["/event-gateway/policies/schema-validation-consume/reference/"],
  },
  {
    title: "page with versioned: true lists only itself",
    path: "/event-gateway/configuration/",
    robots: "follow,index",
    dropdown: ["/event-gateway/configuration/"],
  },
]);
