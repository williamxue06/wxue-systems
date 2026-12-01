# Large website teardown

> Complete this after inspecting a public website in Chrome DevTools. Record what you actually observe; request counts and transferred data can change between visits.

| Question | Observation |
|---|---|
| Site and page | Gonzaga University homepage — `https://www.gonzaga.edu/` |
| How many requests did the page make? | 135 requests. |
| How much data was transferred, and how long until it finished loading? | 8.3 MB transferred; Network shows Finish: 2.11 s. It also shows Load: 1.97 s. |
| How many requests went to another domain? | I counted **82** requests to outside domains in the domain-sorted Network screenshots, excluding requests injected by browser extensions. Examples: `cdn.jsdelivr.net` (JavaScript library CDN), `connect.facebook.net` (Facebook SDK/social integration), `api.curator.io` (Curator social-feed API), and `curator-assets.b-cdn.net` (social-feed images served from a CDN). These purposes are guesses based on the domain names and request initiators. |
| Fetch/XHR request returning JSON | `GET https://api.curator.io/restricted/feeds/2bf1bd20-7510-4e63-8dfb-8b49e2a6c5c2/posts?limit=25&hasPoweredBy=true&image_width=480` returned `200 OK` and `application/json`. The response contains social-feed post information, including the network (Instagram), post approval status, and media details/URLs. |
| Interaction and its new request | Searched for `engineering`; Gonzaga returned search results, including the School of Engineering and Applied Science. The browser sent `GET https://www.gonzaga.edu/search?query=engineering`, which returned `200 OK`. |
| Cookies and localStorage | Cookie names shown: `__cf_bm`, `AMP_ae7b5071dc`, `AMP_MKTG_ae7b5071dc`, `AWSALB`, `AWSALBCORS`, `dxp-sessionid`, and `SQ_SYSTEM_SESSION` (the table showed `dxp-sessionid` twice). Local storage keys shown: `AMP_unsent_ae7b5071dc`, `debug`, and `shopifySelectors`. Values are intentionally not recorded. |
| Browser work and server work | The browser displays the page, accepts the search term, sends it in a GET request, and displays the results it receives. Gonzaga's server-side search handles the request and returns the results page. The browser also receives social-feed JSON from Curator and displays the posts. DevTools shows the requests and responses, but it does not reveal the exact internal search or database implementation. |

## What surprised me

I was surprised that the Gonzaga page made 135 requests because that was a lot more than I expected. I also noticed that one page loads many separate files and depends on outside services, such as Curator to provide social media posts and images.
