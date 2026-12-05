import generatedPosts from "./generated/blog-posts.json";
import manualPosts from "./manual-blog-posts.json";
import recoveredPosts from "./cloudflare-recovered-blog-posts.json";
import currentPosts from "./current-blog-posts.json";
import dogCostGuideUpdates from "./dog-cost-guide-updates.json";

// Keep targeted editorial updates separate from the bulk CMS exports.
function applyDogCostGuideUpdate(post) {
  const update = Object.hasOwn(dogCostGuideUpdates, post.slug) && dogCostGuideUpdates[post.slug];
  if (!update) return post;
  return {
    ...post,
    ...update,
    ...(post.content === post.body ? { content: update.body } : {}),
    media: post.media?.map((item) => item.value === post.body ? { ...item, value: update.body } : item),
    raw: { ...post.raw, "Updated On": update.lastModified }
  };
}

const authoredPosts = [...currentPosts, ...recoveredPosts, ...manualPosts].map(applyDogCostGuideUpdate);
const manualSlugs = new Set(authoredPosts.map((post) => post.slug).filter(Boolean));

export default [
  ...authoredPosts.filter((post, index) =>
    authoredPosts.findIndex((candidate) => candidate.slug === post.slug) === index),
  ...generatedPosts.filter((post) => !manualSlugs.has(post.slug))
].sort((a, b) => {
  const aDate = new Date(a.raw?.["Published On"] || 0).getTime();
  const bDate = new Date(b.raw?.["Published On"] || 0).getTime();
  return bDate - aDate;
});
