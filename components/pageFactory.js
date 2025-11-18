//@ts-check
import { VoiceworxHeader } from "./voiceworx/voiceworx-header";

const { CnxLoginPage } = require("../pages/cnx-chat/login-page");
const { Header } = require("./header");
const { Prompt } = require("./prompt");
const { RightSideMenu } = require("./right-side-menu");
import { LeftSideMenu } from "./left-side-menu";
import { AdminCenterTeamPage } from "../pages/admin-center/teams-page";
import { TeamAssistantsPage } from "../pages/admin-center/team-assistants-page";
import { ManageAssistantsPage } from "../pages/admin-center/manage-assistants-page";
import { AdminCenterLoginPage } from "../pages/admin-center/admin-center-login-page";
import { TeamConfigurationsPage } from "../pages/admin-center/team-configurations-page";
import { TokenRequestsPage } from "../pages/admin-center/token-requests-page";
import { RedisCachePage } from "../pages/admin-center/redis-cache-page";
//voiceworx components
import { VoiceworxLoginPage } from "../pages/voiceworx/voiceworx-login-page";
import { BlueprintLibrary } from "./voiceworx/blueprint-library";
import { AssistantPublishList } from "./voiceworx/assistant-publish-list";
import { VoiceworxNavigationBar } from "./voiceworx/voiceworx-navigation";
import { VoiceworxCustomAppsPage } from "../pages/voiceworx/voiceworx-custom-apps-page";
//Admin center components
import { AdminCenterLeftPanel } from "./admin-center/admin-center-left-panel";
import { AddAssistantPage } from "../pages/admin-center/add-assistant-page";
import { AssistantLibrary } from "./assistant-library";
import { PaginationComponent } from "./admin-center/pagination-component";

const { ChatWindow } = require("./chat-window");

export class PageFactory {
  constructor(page) {
    this.page = page;
  }

  createComponent(type) {
    switch (type) {
      //TODO: Removing case "login"- will be refactored in separate pr
      //case "login":
      //  return new CnxLoginPage(this.page);
      //cnxchat components:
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
      //admin center components:
      case "adminCenterLeftPanel":
        return new AdminCenterLeftPanel(this.page);
      case "adminCenterPagination":
        return new PaginationComponent(this.page);
      //voiceworks components:
      case "voiceworxHeader":
        return new VoiceworxHeader(this.page);
      case "blueprint":
        return new BlueprintLibrary(this.page);
      case "assistantPublishList":
        return new AssistantPublishList(this.page);
      case "voiceworxNavigation":
        return new VoiceworxNavigationBar(this.page);
      case "assistantLibrary":
        return new AssistantLibrary(this.page);
      default:
        throw new Error(`Unknown page type: ${type}`);
    }
  }

  createPage(type) {
    switch (type) {
      //cnxchat pages:
      case "cnxchatlogin":
        return new CnxLoginPage(this.page);
      //Admin center pages:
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
      //Voiceworx pages:
      case "voiceworxSignInPage":
        return new VoiceworxLoginPage(this.page);
      case "voiceworxCustomAppsPage":
        return new VoiceworxCustomAppsPage(this.page);
      default:
        throw new Error(`Unknown page type: ${type}`);
    }
  }
}
