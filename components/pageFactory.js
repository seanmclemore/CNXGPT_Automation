//@ts-check
const { CnxLoginPage } = require('../pages/cnx-chat/login-page');
const { Header } = require('./header');
const { Prompt } = require('./prompt');
const { RightSideMenu } = require('./right-side-menu');
import { LeftSideMenu } from './left-side-menu';
import { AdminCenterTeamPage } from '../pages/admin-center/teams-page';
import { AdminCenterLoginPage } from '../pages/admin-center/login-page';
const { ChatWindow } = require('./chat-window');

export class PageFactory {

    constructor(page) {
        this.page = page;
    }

    createComponent(type) {
        switch (type) {
            case 'header':
                return new Header(this.page);
            case 'rightMenu':
                return new RightSideMenu(this.page);
            case 'leftMenu':
                return new LeftSideMenu(this.page);
            case 'prompt':
                return new Prompt(this.page);
            case 'chatWindow':
                return new ChatWindow(this.page);
            default:
                throw new Error(`Unknown page type: ${type}`);
        }
    }
    createPages(type) {
        switch (type) {
            case 'login':
                return new CnxLoginPage(this.page);
            case 'adminCenterlogin':
                return new AdminCenterLoginPage(this.page);
            case 'adminCenterTeams':
                return new AdminCenterTeamPage(this.page);
            default:
                throw new Error(`Unknown page type: ${type}`);

        }
    }
}