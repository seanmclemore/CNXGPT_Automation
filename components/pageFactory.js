//@ts-check
const { CnxLoginPage } = require("../pages/cnx-chat/login-page");
const { Header } = require("./header");
const { Prompt } = require("./prompt");
const { RightSideMenu } = require("./right-side-menu");
import { LeftSideMenu } from "./left-side-menu";
import { AdminCenterTeamPage } from "../pages/admin-center/teams-page";
import { TeamAssistantsPage } from "../pages/admin-center/team-assistants-page";
import { ManageAssistantsPage } from "../pages/admin-center/manage-assistants-page";
import { AdminCenterLoginPage } from "../pages/admin-center/login-page";
import { TeamConfigurationsPage } from "../pages/admin-center/team-configurations-page";
import { TokenRequestsPage } from "../pages/admin-center/token-requests-page";
import { RedisCachePage } from "../pages/admin-center/redis-cache-page";

//Admin center components
import { AdminCenterLeftPanel } from "../components/admin-center/admin-center-left-panel";
import { AddAssistantPage } from "../pages/admin-center/add-assistant-page";

const { ChatWindow } = require("./chat-window");

export class PageFactory {
  constructor(page) {
    this.page = page;
  }

  createComponent(type) {
    switch (type) {
      //TODO: Removing case "login"- will be refactored in separate pr
      case "login":
        return new CnxLoginPage(this.page);
      case "header":
        return new Header(this.page);
      case "rightMenu":
        return new RightSideMenu(this.page);
      case "leftMenu":
        return new LeftSideMenu(this.page);
      case "prompt":
        return new Prompt(this.page);
      case "chatWindow":
        return new ChatWindow(this.page);
      case "adminCenterLeftPanel":
        return new AdminCenterLeftPanel(this.page);
      default:
        throw new Error(`Unknown page type: ${type}`);
    }
  }

  createPage(type) {
    switch (type) {
      case "cnxchatlogin":
        return new CnxLoginPage(this.page);
      case "adminCenterlogin":
        return new AdminCenterLoginPage(this.page);
      case "adminCenterTeams":
        return new AdminCenterTeamPage(this.page);
      case "teamAssistantPage":
        return new TeamAssistantsPage(this.page);
      case "manageAssistantPage":
        return new ManageAssistantsPage(this.page);
      case "addAssistantPage":
        return new AddAssistantPage(this.page);
      case "teamConfigurationsPage":
        return new TeamConfigurationsPage(this.page);
      case "tokenRequestsPage":
        return new TokenRequestsPage(this.page);
      case "redisCachePage":
        return new RedisCachePage(this.page);
      default:
        throw new Error(`Unknown page type: ${type}`);
    }
  }
}
