const {chromium}=require('playwright-core');
(async()=>{
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
const page=await browser.newPage({viewport:{width:1280,height:800}});
for(const [name,path] of [['catalog','katalog'],['home',''],['reader','baca/5']]){
await page.goto('https://libris-arvirizqi.vercel.app/'+path,{waitUntil:'domcontentloaded',timeout:45000});
await page.waitForTimeout(5500);
await page.addStyleTag({content:'nextjs-portal{display:none!important}'});
console.log(name,(await page.locator('body').innerText()).slice(0,240));
await page.screenshot({path:'public/'+name+'.jpg',quality:94});
if(name==='home'&&await page.locator('.deal').count()){
await page.getByText('Berpetualang',{exact:true}).first().click();
await page.waitForTimeout(1200);
await page.locator('section:has(.deal)').screenshot({path:'public/mood.jpg',quality:95});
}
}
}finally{await browser.close()}
})();

