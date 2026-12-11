import { readReleases, releasePaths } from "../../support/releases.js";
import { describeReferencePages } from "./cases.js";

const meshV2Releases = readReleases("products/mesh.yml").filter((release) => release.release.startsWith("2."));

describeReferencePages("Mesh reference pages", [
  {
    title: "page that is not versioned is scoped to latest and has no dropdown",
    path: "/mesh/upgrade/",
    robots: "follow,index",
    dropdown: "none",
  },
  {
    title: "policy reference page lists only itself",
    path: "/mesh/policies/meshaccesslog/reference/",
    robots: "follow,index",
    dropdown: ["/mesh/policies/meshaccesslog/reference/"],
  },
  {
    title: "policy reference page for a previous major lists the releases of that major",
    path: "/mesh/v2/policies/meshaccesslog/reference/",
    robots: "nofollow,noindex",
    canonical: "/mesh/policies/meshaccesslog/reference/",
    dropdown: releasePaths("/mesh/v2/policies/meshaccesslog/reference/", meshV2Releases),
  },
]);
