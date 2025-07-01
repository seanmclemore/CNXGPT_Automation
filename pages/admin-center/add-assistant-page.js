//@ts-check

export class AddAssistantPage {
  constructor(page) {
    this.setPage(page);
  }

  setPage(page) {
    this.page = page;
    this.assistantName = page.locator("#assistantName");
    this.category = page.locator("#category");
    this.description = page.locator("#description");
    this.instructions = page.locator("#instructions");
    this.model = page.locator("#model");
    this.createdby = page.locator("#createdBy");
    this.owners = page.locator("#category");
    this.sharedWith = page.locator("#shareWith");
    this.teams = page.locator("div.mb-3 div.scroll-div div label").first();
    this.addBtn = page.getByRole("button", { name: "Add", exact: true });
    this.UpdateBtn = page.getByRole("button", { name: "Update", exact: true });
    this.closeBtn = page.locator(".modal-content button.btn-close");
  }
}
