//@ts-check
const { LoginPage } = require('../pages/login-page');
const { Assertions } = require('../utils/assertions');
const { Header } = require('../components/header');
const { Prompt } = require('../components/prompt');
const { RightSideMenu } = require('../components/right-side-menu');
const { ChatWindow } = require('../components/chat-window');

export class POManager {

    constructor(page) {
        this.loginPage = new LoginPage(page);
        this.header = new Header(page);
        this.rightMenu = new RightSideMenu(page);
        this.assert = new Assertions(page);
        this.prompt = new Prompt(page);
        this.chatWindow = new ChatWindow(page);
    }

    getLoginPage() {
        return this.loginPage;
    }

    getHeader() {
        return this.header;
    }

    getRightMenu() {
        return this.rightMenu;
    }
    getPrompt() {
        return this.prompt;
    }
    getChatWindow() {
        return this.chatWindow;
    }
    getAssert() {
        return this.assert;
    }
}