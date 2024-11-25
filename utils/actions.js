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

  /**
   * This method will download the file under test-results folder
   * @param {object} download object
   * @param {string} fileName provide filename
   */
  async downloadFile(download, fileName) {
    await download.saveAs("test-results/" + fileName);
  }
}
