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
    this.searchBox = page.locator('input[type="text"]');
    this.redisCacheTitle = page.locator("div.pageTitle", { hasText: "Redis Cache Management" });
  }
}
