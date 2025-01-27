import { test as base } from "./base.fixture";

import { VoiceworxLoginPage } from "../pages/voiceworx/voiceworx-login-page";
import { BlueprintLibrary } from "../components/voiceworx/blueprint-library";
import { AssistantPublishList } from "../components/voiceworx/assistant-publish-list";
import { VoiceworxNavigationBar } from "../components/voiceworx/voiceworx-navigation";
import { VoiceworxCustomAppsPage } from "../pages/voiceworx/voiceworx-custom-apps-page";
import { VoiceworxHeader } from "../components/voiceworx/voiceworx-header";

exports.test = base.extend({
  voiceworxTab: async ({ context }, use) => {
    const voiceworxTab = await context.newPage();
    await use(voiceworxTab);
    await voiceworxTab.close();
  },

  voiceworxSignInPage: async ({ voiceworxTab, voiceworxURL }, use) => {
    const voiceworxSignInPage = new VoiceworxLoginPage(voiceworxTab, voiceworxURL);
    voiceworxSignInPage.signInToVoiceworx();
    await use(voiceworxSignInPage);
  },
  voiceworxCustomAppsPage: async ({ voiceworxTab }, use) => {
    const voiceworxCustomAppsPage = new VoiceworxCustomAppsPage(voiceworxTab);
    await use(voiceworxCustomAppsPage);
  },
  voiceworxHeader: async ({ voiceworxTab }, use) => {
    const voiceworxHeader = new VoiceworxHeader(voiceworxTab);
    await use(voiceworxHeader);
  },
  blueprint: async ({ voiceworxTab }, use) => {
    const blueprint = new BlueprintLibrary(voiceworxTab);
    await use(blueprint);
  },
  assistantPublishList: async ({ voiceworxTab }, use) => {
    const assistantPublishList = new AssistantPublishList(voiceworxTab);
    await use(assistantPublishList);
  },
  voiceworxNavigation: async ({ voiceworxTab }, use) => {
    const voiceworxNavigation = new VoiceworxNavigationBar(voiceworxTab);
    await use(voiceworxNavigation);
  },
});
