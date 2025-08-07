/**
 * @module RedisCache
 */

export class RedisCachePage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.pageTitle = page.locator("h3", { hasText: "Redis Cache Management" });
    this.deleteBtn = page.getByText("Delete");
    this.searchBox = page.locator('input[type="text"]');
    this.alertLabel = page.locator("p", { hasText: "No cache keys found." });
    this.redisCacheTitle = page.locator("div.pageTitle", { hasText: "Redis Cache Management" });
  }

  async searchKey(cacheKeyName) {
    try {
      await this.searchBox.waitFor({ state: "visible" });
      await this.searchBox.fill(cacheKeyName);
      await this.page.waitForLoadState();
    } catch (error) {
      console.error(`Failed executing cache key search for: ${cacheKeyName}`, error);
    }
  }
}
