//@ts-check
const { LoginPage } = require('../pages/login-page');
const { Assertions } = require('../utils/assertions');
const { Header } = require('../components/header');
const { Prompt } = require('../components/prompt');
const { RightSideMenu } = require('../components/right-side-menu');
const { ChatWindow } = require('../components/chat-window');

export class PageFactory {

    constructor(page) {
        this.page = page;
    }

    createComponent(type) {
        switch (type) {
            case 'login':
                return new LoginPage(this.page);
                break;
            case 'header':
                return new Header(this.page);
                break;
            case 'rightMenu':
                return new RightSideMenu(this.page);
                break;
            case 'prompt':
                return new Prompt(this.page);
                break;
            case 'chatWindow':
                return new ChatWindow(this.page);
                break;
            case 'assert':
                return new Assertions(this.page);
                break;
            default:
                throw new Error(`Unknown page type: ${type}`);
        }
    }
}