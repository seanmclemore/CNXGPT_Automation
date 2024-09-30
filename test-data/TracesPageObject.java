package com.cucumber.pageobjects;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.FindBy;
import org.openqa.selenium.support.PageFactory;

import java.util.List;

public class TracesPageObject {
	private final WebDriver driver;
	
	public TracesPageObject(WebDriver driver) {
		this.driver=driver;
		PageFactory.initElements(driver, this);
	}

	@FindBy(xpath="//input[@name='email']")
	private WebElement email;
	
	@FindBy(xpath="//input[@name='Password']")
	public WebElement password;
	
	@FindBy(xpath="//button[text()='Sign in']")
	private WebElement signin;

	
	@FindBy(xpath="//ul[@role='list']//following::a[contains(text(),'Traces')]")
	public WebElement tracemenu;
	
	@FindBy(xpath="(//tbody//td)[3]")
	public WebElement traceid;
	
	@FindBy(xpath="(//code[@class='json-view json-view_github w-full'])[2]")
	private WebElement responsecontent;

	@FindBy(xpath="(//code[@class='json-view json-view_github w-full'])[1]")
	private WebElement responseusercontent;

	@FindBy(xpath="((//code[@class='json-view json-view_github w-full'])[2]//span[@class='json-view--string'])")
	private WebElement useridjsoncontent;
	
	@FindBy(xpath="(//ul[@role='list']//following::button)[1]")
	public WebElement tracing;
	
	@FindBy(xpath="//button[@type='button']//span[text()='Close']")
	public WebElement closebutton;
	
	@FindBy(xpath="//button[contains(text(),'Azure AD')]")
	public WebElement azuresignin;
	
	@FindBy(xpath="//input[@name='loginfmt']")
	public WebElement adfslogin;
	
	@FindBy(xpath="//input[@type='submit']")
	public WebElement adfssubmit;
	
	@FindBy(xpath="//div[@id='passwordArea']//input")
	public WebElement ssopassword;
	
	@FindBy(xpath="//div[@id='submissionArea']//span[@id='submitButton']")
	public WebElement ssosignin;
	
	@FindBy(xpath="//input[@type='button']")
	public WebElement yesbutton;
	
	
	@FindBy(xpath="//ul[@role='list']//a[contains(text(),'Dashboard')]")
	private WebElement dashboard;
	
	@FindBy(xpath="(//div//p)[1]")
	public WebElement tracescount;
	
	@FindBy(css="button[aria-haspopup='menu'] span.truncate")
	private WebElement userlogoff;
	
	@FindBy(xpath="//a[contains(text(),'Sign out')]")
	private WebElement signout;
	
	
	@FindBy(xpath="(//button[@role=\"combobox\"])[2]")
	private WebElement daterange;
	

	
	@FindBy(xpath="//div[@role='option']//span[contains(text(),'30 minutes')]")
	private WebElement thirtyminutes;
	

	@FindBy(xpath="//input[contains(@placeholder,'Search by')]")
	public WebElement search;
	
	@FindBy(xpath="//button[contains(text(),'Search')]")
	private WebElement searchbutton;
	
	@FindBy(xpath="(//span[contains(text(),'content')])[2]//following::span")
	private WebElement jsoncontent;

	@FindBy(css="a#redirectToIdpLink")
	public WebElement userYourPasswordInsteadLink;

	@FindBy(xpath="//button[text()='JSON']")
	public WebElement jsonBtn;

	@FindBy(xpath = "(//div[contains(@class, 'tremor-BarList-labelWrapper flex justify-end items-center')])[3]//p")
	public WebElement liteLlmAcompletionCountLabel;
	
	public WebElement getTraceMenu() {
		return tracemenu;
		
	}
	
	public WebElement getSignOut() {
		return signout;
		
	}
	public WebElement getTraceId() {
		return traceid;
	}
	
	public WebElement getResponseContent() {
		return responsecontent;
	}

	public WebElement getResponseUserContent(){
		return responseusercontent;
	}
	
	public WebElement getEmail() {
		return email;
	}
	
	
	public WebElement getPassword() {
		return password;
	}
	
	
	public WebElement getSignIn() {
		return signin;
	}
	
	public WebElement getTracing() {
		return tracing;
	}
	public WebElement getClosebutton() {
		return closebutton;
	}
	
	public WebElement getAzureSignIn() {
		return azuresignin;
	}
	
	public WebElement getAdfsLoginid() {
		return adfslogin;
	}
	
	public WebElement getAdfsSubmit() {
		return adfssubmit;
	}

	public WebElement getSsoPassword() {
		return ssopassword;
	}

	public WebElement getSsosignIn() {
		return ssosignin;
		
	}
	
	public WebElement getYesButton() {
		return yesbutton;
		
	}
	
	public WebElement getDashboardMenu() {
		return dashboard;
		
	}
	
	public WebElement getTracesCount() {
		return tracescount;
		
	}
	
	public WebElement getUserLogOff() {
		return userlogoff;
		
	}
	public WebElement selectDateRange() {
		return daterange;
		
		}
	
public WebElement getthrityminutes() {
		return thirtyminutes;
		
		}


public WebElement getsearch() {
	return search;
	
	}

public WebElement getsearchbutton() {
	return searchbutton;
	
	}
public WebElement getJsonContent() {
	return jsoncontent;
	
}
public WebElement getUserIdJsonContent() {
	return useridjsoncontent;
	
}

	public WebElement getJsonBtn() {
		return jsonBtn;

	}

private WebElement selectDateRange;
	public WebElement getDateRange(String dateRange) {
		String daterangestr = "//div[@dir='ltr']//*[contains(text(),'replaceDate')]";
		 daterangestr = daterangestr.replace("replaceDate", dateRange);
		 System.out.println(daterangestr);
		selectDateRange=driver.findElement(By.xpath(daterangestr));
		return selectDateRange;
		
	}

	public void clickUseYourPasswordLink(){
		try{
			if(driver.findElements(By.cssSelector("a#redirectToIdpLink")).size() > 0 && userYourPasswordInsteadLink.isDisplayed()){
				userYourPasswordInsteadLink.click();
			}
		}catch (Exception e){
			System.out.println("Element was not found");
		}
	}

//	public boolean isJsonButtonDisplayed() {
//		boolean isDisplayed = false;
//		try {
//			if (jsonBtn.isDisplayed())
//				isDisplayed= true;
//		} catch (Exception e) {
//			System.out.println("Element was not found");
//		}
//		return isDisplayed;
//	}

	public String getliteLlmAcompletionCountLabel(){
		return liteLlmAcompletionCountLabel.getText();
	}

	public String getAcompletionTracesCount(){
		String count = "" ;
		List<WebElement> elementList = driver.findElements(By.xpath("(//div[contains(@class, 'tremor-BarList-bar group w-full flex items-center')])//p"));
		for (int i=1; i<= elementList.size();i++) {
			WebElement ElementLabel = driver.findElement(By.xpath("(//div[contains(@class, 'tremor-BarList-bar group w-full flex items-center')])[" + i + "]//p"));
			if(ElementLabel.getText().trim().contains("litellm-acompletion")){
				String elementPath = "(//div[contains(@class, 'tremor-BarList-labelWrapper flex justify-end items-center')])[" + i + "]//p";
				count = driver.findElement(By.xpath(elementPath)).getText();
				break;
			}
		}
		return count;
	}

}



