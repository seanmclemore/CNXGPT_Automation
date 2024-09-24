export class Actions {
  constructor(page) {
    this.page = page;
  }

 /**
   * Scrolls down the page by one viewport height.
 */
  async scrolldown() {
    await this.page.evaluate(() => {
        window.scrollBy(0, window.innerHeight);
      });
    }
}